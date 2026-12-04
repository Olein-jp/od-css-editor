#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
output_dir="$(mkdir -p "${1:-dist}" && cd "${1:-dist}" && pwd)"
temp_dir=$(mktemp -d)
trap 'rm -rf "$temp_dir"' EXIT
package="$temp_dir/od-css-editor"
mkdir -p "$package/languages" "$package/licenses"
cp od-css-editor.php readme.txt LICENSE "$package/"
cp -R build "$package/"
cp languages/*.mo languages/*-od-css-editor.json "$package/languages/"
for dependency in node_modules/@codemirror/* node_modules/@lezer/* node_modules/@marijn/find-cluster-break \
	node_modules/{codemirror,crelt,style-mod,w3c-keyname,@wordpress/icons}; do
	name=${dependency#node_modules/}
	license=( "$dependency"/LICENSE* )
	cp "${license[0]}" "$package/licenses/${name//\//-}.txt"
done
(cd "$temp_dir" && zip -q -r od-css-editor.zip od-css-editor)
mv "$temp_dir/od-css-editor.zip" "$output_dir/od-css-editor.zip"
