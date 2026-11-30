FROM python:3.13-slim

WORKDIR /app
COPY server.py index.html style.css script.js admin.css ./
COPY assets/ ./assets/

RUN mkdir /app/data && chown 10001:10001 /app/data
USER 10001:10001

ENV PYTHONUNBUFFERED=1
EXPOSE 8080
HEALTHCHECK CMD ["python", "-c", "from urllib.request import urlopen; urlopen('http://127.0.0.1:8080/healthz', timeout=3).close()"]
CMD ["python", "server.py", "--host", "0.0.0.0"]
