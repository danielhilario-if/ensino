from django.urls import path

from . import gestao, views

urlpatterns = [
    path("responder/", views.responder, name="responder"),
    path("resultados/", views.resultados, name="resultados"),
    path("coleta-atual/", views.coleta_atual, name="coleta_atual"),
    # Área do organizador
    path("gestao/sessao/", gestao.sessao, name="gestao_sessao"),
    path("gestao/entrar/", gestao.entrar, name="gestao_entrar"),
    path("gestao/sair/", gestao.sair, name="gestao_sair"),
    path("gestao/coletas/", gestao.coletas, name="gestao_coletas"),
    path("gestao/coletas/limpar/", gestao.limpar, name="gestao_limpar"),
    path("gestao/coletas/arquivar/", gestao.arquivar, name="gestao_arquivar"),
    path("gestao/coletas/<int:pk>/renomear/", gestao.renomear, name="gestao_renomear"),
    path("gestao/coletas/<int:pk>/excluir/", gestao.excluir, name="gestao_excluir"),
    path("gestao/coletas/<int:pk>/csv/", gestao.exportar_csv, name="gestao_csv"),
]
