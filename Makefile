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
	@echo "TODO: configure 'test' (pending spec: characterization-tests with Jest + RNTL)" >&2; exit 1

test-diff:
	@echo "TODO: configure 'test-diff' (depends on 'test')" >&2; exit 1

build:
	@echo "TODO: configure 'build' in Makefile" >&2; exit 1

scan:
	npm audit --omit=dev --audit-level=high

e2e:
	@echo "TODO: configure 'e2e' in Makefile" >&2; exit 1

release:
	@echo "TODO: configure 'release' in Makefile" >&2; exit 1

# ai-workflow doctor exit 3 = warnings only (e.g. TODO verbs); fail only on real failures.
doctor:
	node --version
	npx --no-install expo --version
	ai-workflow doctor --project . || [ $$? -eq 3 ]
