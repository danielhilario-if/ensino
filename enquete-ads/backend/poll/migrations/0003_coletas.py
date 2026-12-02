import django.db.models.deletion
from django.db import migrations, models


def criar_coleta_inicial(apps, schema_editor):
    """Põe as respostas que já existem numa primeira coleta ativa."""
    Coleta = apps.get_model("poll", "Coleta")
    Resposta = apps.get_model("poll", "Resposta")
    coleta = Coleta.objects.create(nome="Aula inaugural ADS", ativa=True)
    Resposta.objects.filter(coleta__isnull=True).update(coleta=coleta)


class Migration(migrations.Migration):

    dependencies = [
        ("poll", "0002_novas_perguntas"),
    ]

    operations = [
        migrations.CreateModel(
            name="Coleta",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("nome", models.CharField(max_length=80)),
                ("ativa", models.BooleanField(default=True)),
                ("criada_em", models.DateTimeField(auto_now_add=True)),
                ("arquivada_em", models.DateTimeField(blank=True, null=True)),
            ],
            options={
                "verbose_name": "coleta",
                "verbose_name_plural": "coletas",
                "ordering": ["-criada_em"],
            },
        ),
        migrations.AddField(
            model_name="resposta",
            name="coleta",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="respostas",
                to="poll.coleta",
            ),
        ),
        migrations.RunPython(criar_coleta_inicial, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="resposta",
            name="coleta",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="respostas",
                to="poll.coleta",
            ),
        ),
        migrations.AlterField(
            model_name="resposta",
            name="voter_id",
            field=models.UUIDField(),
        ),
        migrations.AddConstraint(
            model_name="resposta",
            constraint=models.UniqueConstraint(fields=("coleta", "voter_id"), name="um_voto_por_coleta"),
        ),
    ]
