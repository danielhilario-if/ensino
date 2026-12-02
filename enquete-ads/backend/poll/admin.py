from django.contrib import admin

from .models import Coleta, Resposta


@admin.register(Coleta)
class ColetaAdmin(admin.ModelAdmin):
    list_display = ("nome", "ativa", "criada_em", "arquivada_em", "total")
    list_filter = ("ativa",)

    @admin.display(description="respostas")
    def total(self, obj):
        return obj.respostas.count()


@admin.register(Resposta)
class RespostaAdmin(admin.ModelAdmin):
    list_display = ("palavra", "cidade", "uf", "perfil", "setor", "pesquisa", "oculta", "coleta", "criado_em")
    list_filter = ("coleta", "uf", "perfil", "uso_ia", "setor", "pesquisa", "oculta")
    list_editable = ("oculta", "cidade")
    search_fields = ("palavra", "cidade")
    readonly_fields = ("voter_id", "criado_em")
    actions = ["ocultar", "mostrar"]

    @admin.action(description="Ocultar palavras selecionadas do telão")
    def ocultar(self, request, queryset):
        queryset.update(oculta=True)

    @admin.action(description="Mostrar palavras selecionadas no telão")
    def mostrar(self, request, queryset):
        queryset.update(oculta=False)
