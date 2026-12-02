import json
import uuid
from collections import Counter

from django.conf import settings
from django.db import IntegrityError
from django.http import FileResponse, Http404, JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from .models import UFS, Coleta, Resposta
from .palavras import bloqueada, chave_cidade, normalizar, normalizar_cidade

PERFIS = dict(Resposta.PERFIL)
USOS = dict(Resposta.USO_IA)
SISTEMAS = dict(Resposta.SISTEMAS)
SETORES = dict(Resposta.SETORES)
PESQUISA = dict(Resposta.PESQUISA)
NOMES_UF = dict(UFS)
MAX_SISTEMAS = 2


def _erro(msg, status=400):
    return JsonResponse({"erro": msg}, status=status)


@csrf_exempt  # enquete anônima, sem login nem sessão
@require_POST
def responder(request):
    try:
        dados = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return _erro("JSON inválido.")

    try:
        voter_id = uuid.UUID(str(dados.get("voter_id", "")))
    except ValueError:
        return _erro("Identificador inválido.")

    uf = str(dados.get("uf", "")).upper()
    cidade = normalizar_cidade(dados.get("cidade", ""))
    perfil = dados.get("perfil")
    uso_ia = dados.get("uso_ia")
    sistemas = dados.get("sistemas") or []
    setor = dados.get("setor")
    pesquisa = dados.get("pesquisa")
    palavra = normalizar(dados.get("palavra", ""))

    if uf not in NOMES_UF:
        return _erro("Escolha o seu estado.")
    if not cidade:
        return _erro("Escreva a sua cidade.")
    if perfil not in PERFIS:
        return _erro("Escolha se está começando ou se já trabalha na área.")
    if uso_ia not in USOS:
        return _erro("Diga se já usou IA.")
    if (
        not isinstance(sistemas, list)
        or not 1 <= len(sistemas) <= MAX_SISTEMAS
        or any(s not in SISTEMAS for s in sistemas)
    ):
        return _erro("Escolha um ou dois tipos de sistema.")
    if setor not in SETORES:
        return _erro("Escolha um setor.")
    if pesquisa not in PESQUISA:
        return _erro("Diga se toparia participar de pesquisa ou extensão.")
    if not palavra:
        return _erro("Escreva uma palavra.")

    # Cidade com termo impróprio não vai para o telão (o estado continua contando)
    if bloqueada(cidade.replace(" ", "")) or any(bloqueada(p) for p in cidade.split()):
        cidade_tela = ""
    else:
        cidade_tela = cidade

    try:
        Resposta.objects.create(
            coleta=Coleta.atual(),
            voter_id=voter_id,
            uf=uf,
            cidade=cidade_tela,
            perfil=perfil,
            uso_ia=uso_ia,
            sistemas=list(dict.fromkeys(sistemas)),
            setor=setor,
            pesquisa=pesquisa,
            palavra=palavra,
            oculta=bloqueada(palavra),
        )
    except IntegrityError:
        return _erro("Você já respondeu. Obrigado!", status=409)

    return JsonResponse({"ok": True}, status=201)


def _contagem(mapa, contador):
    return [{"chave": k, "rotulo": v, "n": contador.get(k, 0)} for k, v in mapa.items()]


@never_cache
@require_GET
def coleta_atual(request):
    """Qual coleta está recebendo respostas (o celular usa para saber se já votou nela)."""
    coleta = Coleta.atual()
    return JsonResponse({"id": coleta.id, "nome": coleta.nome})


def agregar(qs):
    """Monta os números das telas de resultado a partir de um conjunto de respostas."""
    total = qs.count()

    perfil = Counter(qs.values_list("perfil", flat=True))
    uso = Counter(qs.values_list("uso_ia", flat=True))
    setor = Counter(qs.values_list("setor", flat=True))
    pesquisa = Counter(qs.values_list("pesquisa", flat=True))
    sistemas = Counter(s for lista in qs.values_list("sistemas", flat=True) for s in (lista or []))
    palavras = Counter(qs.filter(oculta=False).values_list("palavra", flat=True))

    # Cidades: agrupa grafias diferentes da mesma cidade no mesmo estado
    cidades, grafias = Counter(), {}
    for cid, uf in qs.exclude(cidade="").values_list("cidade", "uf"):
        chave = (chave_cidade(cid), uf)
        cidades[chave] += 1
        grafias.setdefault(chave, Counter())[cid] += 1
    # Mostra a grafia mais usada; no empate, a que tem acento ("Catalão" e não "Catalao")
    rotulos = {
        c: max(g.items(), key=lambda it: (it[1], sum(ord(ch) > 127 for ch in it[0])))[0]
        for c, g in grafias.items()
    }
    estados = Counter(u for u in qs.values_list("uf", flat=True) if u)

    return {
        "total": total,
        "perfil": _contagem(PERFIS, perfil),
        "uso_ia": _contagem(USOS, uso),
        "sistemas": sorted(_contagem(SISTEMAS, sistemas), key=lambda i: -i["n"]),
        "setor": sorted(_contagem(SETORES, setor), key=lambda i: -i["n"]),
        "pesquisa": _contagem(PESQUISA, pesquisa),
        "locais": {
            "total_cidades": len(cidades),
            "total_estados": len(estados),
            "cidades": [
                {"cidade": rotulos[c], "uf": c[1], "n": n} for c, n in cidades.most_common(6)
            ],
            "estados": [
                {"uf": u, "nome": NOMES_UF[u], "n": n} for u, n in estados.most_common()
            ],
        },
        "palavras": [{"texto": t, "n": n} for t, n in palavras.most_common(40)],
    }


@never_cache
@require_GET
def resultados(request):
    """Resultados da coleta ativa. Coletas arquivadas (?coleta=ID) só para o organizador."""
    coleta_id = request.GET.get("coleta")
    if coleta_id:
        if not (request.user.is_authenticated and request.user.is_staff):
            return _erro("Entre como organizador para ver coletas arquivadas.", status=403)
        coleta = Coleta.objects.filter(pk=coleta_id).first() if coleta_id.isdigit() else None
        if coleta is None:
            return _erro("Coleta não encontrada.", status=404)
    else:
        coleta = Coleta.atual()
    dados = agregar(coleta.respostas.all())
    dados["coleta"] = {"id": coleta.id, "nome": coleta.nome, "ativa": coleta.ativa}
    return JsonResponse(dados)


@never_cache
def spa(request):
    """Entrega o index.html do React para as rotas do front."""
    index = settings.FRONTEND_DIST / "index.html"
    if not index.exists():
        raise Http404("Frontend não compilado. Rode `npm run build` na pasta frontend.")
    return FileResponse(open(index, "rb"), content_type="text/html; charset=utf-8")
