from django.contrib import admin
from django.urls import include, path, re_path

from poll.views import spa

admin.site.site_header = "Enquete ADS · Administração"
admin.site.site_title = "Enquete ADS"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("poll.urls")),
    # Qualquer outra rota (/, /telao, /resultados) entrega o React
    re_path(r"^(?!api/|admin/|static/).*$", spa),
]
