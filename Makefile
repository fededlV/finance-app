# Unified 10-Verb Command Contract (Makefile fallback)
# Auto-wired from detected project manifests; replace remaining TODOs as needed.

SHELL := /usr/bin/env bash
.SHELLFLAGS := -euo pipefail -c

.PHONY: help setup lint fmt fmt-fix test test-diff build scan e2e release doctor

help:
	@echo 'Available targets: setup lint fmt fmt-fix test test-diff build scan e2e release doctor'

setup:
	npm ci

lint:
	npm run lint
	npm run typecheck

fmt:
	npm run fmt:check

fmt-fix:
	npm run fmt

test:
	npx --no-install jest --ci

test-diff:
	npm run test:diff

build:
	rm -rf .expo/dry-run
	EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 EXPO_PUBLIC_API_URL=https://example.invalid npx --no-install expo export --platform android --platform web --output-dir .expo/dry-run

scan:
	./scripts/sca-gate.sh

e2e:
	@echo "TODO: configure 'e2e' in Makefile" >&2; exit 1

release:
	@echo "TODO: configure 'release' in Makefile" >&2; exit 1

# ai-workflow doctor exit 3 = warnings only (e.g. TODO verbs); fail only on real failures.
doctor:
	node --version
	npx --no-install expo --version
	ai-workflow doctor --project . || [ $$? -eq 3 ]
