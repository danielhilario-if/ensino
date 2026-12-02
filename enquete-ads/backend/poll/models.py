from django.db import models


class Resposta(models.Model):
    PERFIL = [
        ("iniciante", "Começando agora"),
        ("trabalha", "Já trabalho na área"),
    ]
    USO_IA = [
        ("frequente", "Uso com frequência"),
        ("experimentou", "Já experimentei"),
        ("nunca", "Nunca usei"),
    ]

    # Identificador anônimo gerado no celular, evita voto duplicado
    voter_id = models.UUIDField(unique=True)
    perfil = models.CharField(max_length=20, choices=PERFIL)
    uso_ia = models.CharField("uso de IA", max_length=20, choices=USO_IA)
    palavra = models.CharField(max_length=30)
    oculta = models.BooleanField(
        "palavra oculta no telão",
        default=False,
        help_text="Marque para tirar a palavra da nuvem sem apagar a resposta.",
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-criado_em"]
        verbose_name = "resposta"
        verbose_name_plural = "respostas"

    def __str__(self):
        return f"{self.get_perfil_display()} · {self.palavra}"
