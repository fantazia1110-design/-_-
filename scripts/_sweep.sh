#!/bin/bash
# usage: sweep.sh SAL RENT END GAMES
cd /tmp/g
SAL=${1} RENT=${2} END=${3} timeout 100 node scripts/economy-time.mjs ${4} > /tmp/sw-${1}-${2}-${3}.txt 2>&1
