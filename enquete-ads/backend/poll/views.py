import json
import uuid
from collections import Counter

from django.conf import settings
from django.db import IntegrityError
from django.http import FileResponse, Http404, JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from .models import Resposta
from .palavras import bloqueada, normalizar

PERFIS = dict(Resposta.PERFIL)
USOS = dict(Resposta.USO_IA)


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

    perfil = dados.get("perfil")
    uso_ia = dados.get("uso_ia")
    palavra = normalizar(dados.get("palavra", ""))

    if perfil not in PERFIS:
        return _erro("Escolha se está começando ou se já trabalha na área.")
    if uso_ia not in USOS:
        return _erro("Diga se já usou IA.")
    if not palavra:
        return _erro("Escreva uma palavra.")

    try:
        Resposta.objects.create(
            voter_id=voter_id,
            perfil=perfil,
            uso_ia=uso_ia,
            palavra=palavra,
            oculta=bloqueada(palavra),
        )
    except IntegrityError:
        return _erro("Você já respondeu. Obrigado!", status=409)

    return JsonResponse({"ok": True}, status=201)


@never_cache
@require_GET
def resultados(request):
    qs = Resposta.objects.all()
    total = qs.count()

    perfil = Counter(qs.values_list("perfil", flat=True))
    uso = Counter(qs.values_list("uso_ia", flat=True))
    palavras = Counter(qs.filter(oculta=False).values_list("palavra", flat=True))

    return JsonResponse(
        {
            "total": total,
            "perfil": [{"chave": k, "rotulo": v, "n": perfil.get(k, 0)} for k, v in PERFIS.items()],
            "uso_ia": [{"chave": k, "rotulo": v, "n": uso.get(k, 0)} for k, v in USOS.items()],
            "palavras": [{"texto": t, "n": n} for t, n in palavras.most_common(40)],
        }
    )


@never_cache
def spa(request):
    """Entrega o index.html do React para as rotas do front."""
    index = settings.FRONTEND_DIST / "index.html"
    if not index.exists():
        raise Http404("Frontend não compilado. Rode `npm run build` na pasta frontend.")
    return FileResponse(open(index, "rb"), content_type="text/html; charset=utf-8")
