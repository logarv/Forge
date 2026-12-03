#!/usr/bin/env sh
set -eu
VERSION=8.13
DIST_ROOT="${HOME}/.gradle/forge-gradle"
GRADLE_HOME="${DIST_ROOT}/gradle-${VERSION}"
if [ ! -x "${GRADLE_HOME}/bin/gradle" ]; then
  mkdir -p "${DIST_ROOT}"
  ZIP="${TMPDIR:-/tmp}/forge-gradle-${VERSION}.zip"
  if command -v curl >/dev/null 2>&1; then curl -fL "https://services.gradle.org/distributions/gradle-${VERSION}-bin.zip" -o "${ZIP}"
  else wget -O "${ZIP}" "https://services.gradle.org/distributions/gradle-${VERSION}-bin.zip"; fi
  unzip -q -o "${ZIP}" -d "${DIST_ROOT}"
  rm -f "${ZIP}"
fi
exec "${GRADLE_HOME}/bin/gradle" "$@"
