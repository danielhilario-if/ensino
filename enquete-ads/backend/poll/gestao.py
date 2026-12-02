"""Área do organizador: login, coletas (limpar, arquivar, excluir) e exportação em CSV.

Tudo aqui exige um usuário com acesso de equipe (is_staff), criado com
`python manage.py createsuperuser`. As chamadas que mudam dados usam a sessão do
Django e o token CSRF.
"""
import csv
import json
from functools import wraps

from django.contrib.auth import authenticate, login, logout
from django.core.cache import cache
from django.db import transaction
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import Coleta, Resposta

MAX_TENTATIVAS = 5
JANELA_BLOQUEIO = 10 * 60  # segundos


def _erro(msg, status=400):
    return JsonResponse({"erro": msg}, status=status)


def _json(request):
    try:
        return json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return {}


def organizador(view):
    @wraps(view)
    def interna(request, *args, **kwargs):
        if not (request.user.is_authenticated and request.user.is_staff):
            return _erro("Entre como organizador.", status=403)
        return view(request, *args, **kwargs)

    return interna


def _ip(request):
    encaminhado = request.META.get("HTTP_X_FORWARDED_FOR", "")
    return encaminhado.split(",")[0].strip() or request.META.get("REMOTE_ADDR", "")


def _coleta_json(c):
    return {
        "id": c.id,
        "nome": c.nome,
        "ativa": c.ativa,
        "criada_em": c.criada_em.isoformat(),
        "arquivada_em": c.arquivada_em.isoformat() if c.arquivada_em else None,
        "total": c.respostas.count(),
    }


# ---------- Sessão ----------

@never_cache
@ensure_csrf_cookie
@require_GET
def sessao(request):
    u = request.user
    logado = u.is_authenticated and u.is_staff
    return JsonResponse({"logado": logado, "usuario": u.get_username() if logado else None})


@require_POST
def entrar(request):
    chave = f"login-falhas:{_ip(request)}"
    if cache.get(chave, 0) >= MAX_TENTATIVAS:
        return _erro("Muitas tentativas. Espere alguns minutos e tente de novo.", status=429)

    dados = _json(request)
    usuario = authenticate(
        request, username=dados.get("usuario", ""), password=dados.get("senha", "")
    )
    if usuario is None or not usuario.is_staff:
        cache.set(chave, cache.get(chave, 0) + 1, JANELA_BLOQUEIO)
        return _erro("Usuário ou senha incorretos.", status=401)

    cache.delete(chave)
    login(request, usuario)
    return JsonResponse({"logado": True, "usuario": usuario.get_username()})


@require_POST
def sair(request):
    logout(request)
    return JsonResponse({"logado": False})


# ---------- Coletas ----------

@never_cache
@require_GET
@organizador
def coletas(request):
    atual = Coleta.atual()
    arquivadas = Coleta.objects.filter(ativa=False).order_by("-arquivada_em", "-criada_em")
    return JsonResponse(
        {"atual": _coleta_json(atual), "arquivadas": [_coleta_json(c) for c in arquivadas]}
    )


@require_POST
@organizador
def limpar(request):
    """Apaga as respostas da coleta ativa (para zerar os testes antes da palestra)."""
    if _json(request).get("confirmar") != "LIMPAR":
        return _erro("Confirmação ausente.")
    atual = Coleta.atual()
    apagadas, _ = atual.respostas.all().delete()
    return JsonResponse({"apagadas": apagadas, "atual": _coleta_json(atual)})


@require_POST
@organizador
def arquivar(request):
    """Guarda a coleta ativa (com as respostas) e abre uma nova, vazia."""
    nome = (_json(request).get("nome") or "").strip()[:80]
    with transaction.atomic():
        atual = Coleta.atual()
        atual.ativa = False
        atual.arquivada_em = timezone.now()
        atual.save(update_fields=["ativa", "arquivada_em"])
        if not nome:
            nome = f"Coleta de {timezone.localtime():%d/%m/%Y %H:%M}"
        nova = Coleta.objects.create(nome=nome, ativa=True)
    return JsonResponse({"arquivada": _coleta_json(atual), "atual": _coleta_json(nova)})


@require_POST
@organizador
def renomear(request, pk):
    coleta = Coleta.objects.filter(pk=pk).first()
    nome = (_json(request).get("nome") or "").strip()[:80]
    if coleta is None:
        return _erro("Coleta não encontrada.", status=404)
    if not nome:
        return _erro("Dê um nome à coleta.")
    coleta.nome = nome
    coleta.save(update_fields=["nome"])
    return JsonResponse(_coleta_json(coleta))


@require_POST
@organizador
def excluir(request, pk):
    """Apaga de vez uma coleta arquivada e as respostas dela."""
    coleta = Coleta.objects.filter(pk=pk, ativa=False).first()
    if coleta is None:
        return _erro("Só dá para excluir coletas arquivadas.", status=404)
    if _json(request).get("confirmar") != "EXCLUIR":
        return _erro("Confirmação ausente.")
    coleta.delete()
    return JsonResponse({"ok": True})


@never_cache
@require_GET
@organizador
def exportar_csv(request, pk):
    coleta = Coleta.objects.filter(pk=pk).first()
    if coleta is None:
        return _erro("Coleta não encontrada.", status=404)

    sistemas = dict(Resposta.SISTEMAS)
    resposta = HttpResponse(content_type="text/csv; charset=utf-8")
    nome_arquivo = f"enquete-ads-coleta-{coleta.id}.csv"
    resposta["Content-Disposition"] = f'attachment; filename="{nome_arquivo}"'
    resposta.write("﻿")  # BOM: o Excel abre com acentos certos
    w = csv.writer(resposta, delimiter=";")
    w.writerow(
        ["data_hora", "estado", "cidade", "perfil", "uso_ia", "tipos_de_sistema",
         "setor", "pesquisa_extensao", "palavra", "palavra_oculta"]
    )
    for r in coleta.respostas.order_by("criado_em"):
        w.writerow([
            timezone.localtime(r.criado_em).strftime("%d/%m/%Y %H:%M:%S"),
            r.uf,
            r.cidade,
            r.get_perfil_display(),
            r.get_uso_ia_display(),
            ", ".join(sistemas.get(s, s) for s in (r.sistemas or [])),
            r.get_setor_display(),
            r.get_pesquisa_display(),
            r.palavra,
            "sim" if r.oculta else "não",
        ])
    return resposta
