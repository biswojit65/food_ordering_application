# ---------------------------------------------------------------------------
# SwiftEats — developer convenience targets
# ---------------------------------------------------------------------------

SHELL := /bin/bash
COMPOSE := docker compose

.DEFAULT_GOAL := help

.PHONY: help up down build rebuild logs ps clean migrate seed reset-db \
        backend-shell frontend-shell db-shell redis-shell test lint format

help: ## Show available targets
	@awk 'BEGIN {FS = ":.*##"; printf "\nUsage:\n  make \033[36m<target>\033[0m\n\nTargets:\n"} /^[a-zA-Z_-]+:.*?##/ { printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

env: ## Create .env from .env.example if missing
	@test -f .env || (cp .env.example .env && echo ".env created from .env.example")

up: env ## Start the full stack
	$(COMPOSE) up -d
	@echo ""
	@echo "SwiftEats is up:"
	@echo "  Web:   http://localhost:$${NGINX_PORT:-8080}"
	@echo "  API:   http://localhost:$${NGINX_PORT:-8080}/api/health"

down: ## Stop and remove containers
	$(COMPOSE) down

build: env ## Build images
	$(COMPOSE) build

rebuild: ## Rebuild from scratch (no cache)
	$(COMPOSE) build --no-cache

logs: ## Tail logs for all services
	$(COMPOSE) logs -f --tail=200

ps: ## Show running services
	$(COMPOSE) ps

clean: ## Stop and remove containers, volumes, networks
	$(COMPOSE) down -v --remove-orphans

migrate: ## Run database migrations
	$(COMPOSE) exec backend npm run migrate

seed: ## Seed database with realistic data
	$(COMPOSE) exec backend npm run seed

reset-db: ## Drop + recreate schema and reseed
	$(COMPOSE) exec backend npm run db:reset

backend-shell: ## Shell into backend container
	$(COMPOSE) exec backend sh

frontend-shell: ## Shell into frontend container
	$(COMPOSE) exec frontend sh

db-shell: ## Postgres psql shell
	$(COMPOSE) exec postgres psql -U $${POSTGRES_USER:-swift} -d $${POSTGRES_DB:-swift_eats}

redis-shell: ## Redis CLI
	$(COMPOSE) exec redis redis-cli

test: ## Run backend tests
	$(COMPOSE) exec backend npm test

test-coverage: ## Run backend tests with coverage
	$(COMPOSE) exec backend npm run test:coverage

test-frontend: ## Run frontend tests
	$(COMPOSE) exec frontend npm test

lint: ## Lint backend and frontend
	$(COMPOSE) exec backend npm run lint
	$(COMPOSE) exec frontend npm run lint

format: ## Format backend and frontend
	$(COMPOSE) exec backend npm run format
	$(COMPOSE) exec frontend npm run format
