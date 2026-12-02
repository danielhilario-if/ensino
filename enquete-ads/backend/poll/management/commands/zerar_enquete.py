from django.core.management.base import BaseCommand

from poll.models import Coleta


class Command(BaseCommand):
    help = "Apaga as respostas da coleta ativa (use depois dos testes, antes da palestra)."

    def add_arguments(self, parser):
        parser.add_argument("--sim", action="store_true", help="Confirma sem perguntar.")

    def handle(self, *args, **opts):
        atual = Coleta.atual()
        total = atual.respostas.count()
        if not opts["sim"]:
            ok = input(f"Apagar {total} respostas da coleta '{atual.nome}'? Digite 'sim': ")
            if ok.strip().lower() != "sim":
                self.stdout.write("Nada foi apagado.")
                return
        atual.respostas.all().delete()
        self.stdout.write(self.style.SUCCESS(f"{total} respostas apagadas da coleta '{atual.nome}'."))
