FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && useradd -m app
COPY backend /app
USER app
ENV PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["uvicorn", "leads.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
