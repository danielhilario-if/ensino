"""Limpeza da palavra digitada e filtro simples para o telão."""
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

BLOQUEADAS_TXT = Path(__file__).with_name("bloqueadas.txt")


def sem_acento(texto: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn"
    )


def normalizar(texto: str) -> str:
    """Fica com a primeira palavra, em minúsculas, só com letras, números e hífen."""
    texto = (texto or "").strip().lower()
    if not texto:
        return ""
    primeira = texto.split()[0]
    primeira = re.sub(r"[^\w\-]", "", primeira, flags=re.UNICODE).strip("-_")
    return primeira[:30]


MINUSCULAS = {"de", "da", "do", "das", "dos", "e", "del"}


def normalizar_cidade(texto: str) -> str:
    """Limpa espaços e padroniza maiúsculas: 'são JOÃO del rei' -> 'São João del Rei'."""
    texto = re.sub(r"[^\w\s'\-]", "", (texto or ""), flags=re.UNICODE)
    partes = texto.split()
    if not partes:
        return ""
    saida = []
    for i, p in enumerate(partes):
        baixa = p.lower()
        if i > 0 and baixa in MINUSCULAS:
            saida.append(baixa)
        elif i > 0 and baixa.startswith("d'") and len(baixa) > 2:
            saida.append("d'" + baixa[2:3].upper() + baixa[3:])  # Santa Bárbara d'Oeste
        elif "-" in p:
            saida.append("-".join(s[:1].upper() + s[1:].lower() for s in p.split("-")))
        else:
            saida.append(baixa[:1].upper() + baixa[1:])
    return " ".join(saida)[:60]


def chave_cidade(cidade: str) -> str:
    """Chave para agrupar a mesma cidade escrita de jeitos diferentes."""
    return sem_acento(cidade).lower().replace("-", " ").strip()


@lru_cache(maxsize=1)
def _bloqueadas() -> frozenset:
    if not BLOQUEADAS_TXT.exists():
        return frozenset()
    linhas = BLOQUEADAS_TXT.read_text(encoding="utf-8").splitlines()
    return frozenset(
        sem_acento(l.strip().lower()) for l in linhas if l.strip() and not l.startswith("#")
    )


def bloqueada(palavra: str) -> bool:
    """Compara a palavra inteira. Termo terminado em * vale como prefixo.

    Comparar pedaços soltos daria falso positivo (ex.: "computação" contém "puta").
    """
    base = sem_acento(palavra.lower())
    for termo in _bloqueadas():
        if termo.endswith("*"):
            if base.startswith(termo[:-1]):
                return True
        elif base == termo:
            return True
    return False
