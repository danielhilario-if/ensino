from django.core.management.base import BaseCommand

from poll.models import Resposta


class Command(BaseCommand):
    help = "Apaga todas as respostas (use depois dos testes, antes da palestra)."

    def add_arguments(self, parser):
        parser.add_argument("--sim", action="store_true", help="Confirma sem perguntar.")

    def handle(self, *args, **opts):
        total = Resposta.objects.count()
        if not opts["sim"]:
            ok = input(f"Apagar {total} respostas? Digite 'sim': ")
            if ok.strip().lower() != "sim":
                self.stdout.write("Nada foi apagado.")
                return
        Resposta.objects.all().delete()
        self.stdout.write(self.style.SUCCESS(f"{total} respostas apagadas."))
