#!/bin/bash
# Setup e start do backend HarmoniqAI localmente
set -e

echo "→ Criando ambiente virtual Python..."
python3 -m venv .venv

echo "→ Instalando dependências..."
.venv/bin/pip install --upgrade pip -q
.venv/bin/pip install -r requirements.txt -q

echo ""
echo "✓ Backend pronto!"
echo ""
echo "Para iniciar o servidor (desenvolvimento — recarrega ao salvar):"
echo "  cd backend && .venv/bin/uvicorn main:app --reload --reload-dir . --port 8000"
echo ""
echo "Para iniciar o servidor (produção — sem reload):"
echo "  cd backend && .venv/bin/uvicorn main:app --port 8000"
echo ""
echo "Para testar:"
echo "  curl http://localhost:8000/health"
