from django.contrib import admin

from .models import Resposta


@admin.register(Resposta)
class RespostaAdmin(admin.ModelAdmin):
    list_display = ("palavra", "perfil", "uso_ia", "oculta", "criado_em")
    list_filter = ("perfil", "uso_ia", "oculta")
    list_editable = ("oculta",)
    search_fields = ("palavra",)
    readonly_fields = ("voter_id", "criado_em")
    actions = ["ocultar", "mostrar"]

    @admin.action(description="Ocultar palavras selecionadas do telão")
    def ocultar(self, request, queryset):
        queryset.update(oculta=True)

    @admin.action(description="Mostrar palavras selecionadas no telão")
    def mostrar(self, request, queryset):
        queryset.update(oculta=False)
