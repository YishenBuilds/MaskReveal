#!/bin/bash
# Double-click in Finder to install MaskReveal.
cd "$(dirname "$0")" || exit 1
./scripts/install.sh
status=$?
read -r -p "按回车关闭 / Press Return to close "
exit $status
