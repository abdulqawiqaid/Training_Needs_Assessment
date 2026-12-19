#!/usr/bin/env bash
set -euo pipefail

if [[ ! -d android/app ]]; then
  echo "Android project is missing. Run 'bunx cap add android' first." >&2
  exit 1
fi

if [[ ! -f google-services.json ]]; then
  echo "google-services.json is missing from the repository root." >&2
  exit 1
fi

cp google-services.json android/app/google-services.json

if ! grep -Eq '^\s*rgcfaIncludeGoogle\s*=\s*true\s*$' android/variables.gradle; then
  cat >> android/variables.gradle <<'EOF'

ext {
    rgcfaIncludeGoogle = true
}
EOF
fi

echo "Firebase Android configuration prepared."
