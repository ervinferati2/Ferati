FROM python:3.12-slim
WORKDIR /app
RUN --mount=type=secret,id=cert PIP_CERT=$(if [ -f /run/secrets/cert ]; then echo /run/secrets/cert; else echo /etc/ssl/certs/ca-certificates.crt; fi) pip install --no-cache-dir Flask~=3.1 Pillow~=12.0 gunicorn~=23.0
COPY app.py .
COPY templates templates
COPY static static
ENV DATA_DIR=/data HTTPS=1
EXPOSE 8000
CMD ["gunicorn","--bind=0.0.0.0:8000","--timeout=90","app:app"]
