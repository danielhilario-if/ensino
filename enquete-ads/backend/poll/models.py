from django.db import models

UFS = [
    ("AC", "Acre"), ("AL", "Alagoas"), ("AP", "Amapá"), ("AM", "Amazonas"), ("BA", "Bahia"),
    ("CE", "Ceará"), ("DF", "Distrito Federal"), ("ES", "Espírito Santo"), ("GO", "Goiás"),
    ("MA", "Maranhão"), ("MT", "Mato Grosso"), ("MS", "Mato Grosso do Sul"), ("MG", "Minas Gerais"),
    ("PA", "Pará"), ("PB", "Paraíba"), ("PR", "Paraná"), ("PE", "Pernambuco"), ("PI", "Piauí"),
    ("RJ", "Rio de Janeiro"), ("RN", "Rio Grande do Norte"), ("RS", "Rio Grande do Sul"),
    ("RO", "Rondônia"), ("RR", "Roraima"), ("SC", "Santa Catarina"), ("SP", "São Paulo"),
    ("SE", "Sergipe"), ("TO", "Tocantins"),
]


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
    SISTEMAS = [
        ("web", "Sites e sistemas web"),
        ("mobile", "Aplicativos para celular"),
        ("dados_ia", "Dados e inteligência artificial"),
        ("jogos", "Jogos"),
        ("seguranca", "Segurança da informação"),
        ("automacao", "Automação e robôs"),
    ]
    SETORES = [
        ("saude", "Saúde"),
        ("agro", "Agronegócio"),
        ("industria", "Indústria e mineração"),
        ("educacao", "Educação"),
        ("publico", "Serviço público"),
        ("proprio", "Negócio próprio"),
    ]
    PESQUISA = [
        ("sim", "Sim, quero!"),
        ("talvez", "Talvez"),
        ("nao", "Ainda não"),
    ]

    # Identificador anônimo gerado no celular, evita voto duplicado
    voter_id = models.UUIDField(unique=True)
    uf = models.CharField("estado", max_length=2, choices=UFS, blank=True, default="")
    cidade = models.CharField(max_length=60, blank=True, default="")
    perfil = models.CharField(max_length=20, choices=PERFIL)
    uso_ia = models.CharField("uso de IA", max_length=20, choices=USO_IA)
    sistemas = models.JSONField("tipos de sistema", default=list, blank=True)
    setor = models.CharField(max_length=20, choices=SETORES, blank=True, default="")
    pesquisa = models.CharField("pesquisa/extensão", max_length=10, choices=PESQUISA, blank=True, default="")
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
        local = f"{self.cidade}/{self.uf}" if self.cidade else self.uf
        return f"{self.get_perfil_display()} · {local} · {self.palavra}"
