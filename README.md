# DX components for generation documents 

## Overview

These are DX components allowing for generating document on-the-fly, link is rendered and upon its clicked document is generated and download is triggered. 


## Prerequisites

Ensure you have access to the following in your system:

- Pega Infinity Server version 25.1 or later

- Git version 2.30 or later

- System node version >= 24.4.1

- System npm version 11.4.2


## Caveats
Server side implemenatation is required fot this component working.  

# How to

## Setup
1. Fork repository to your own GitHub account.
2. Clone the fork
```shell
git clone https://github.com/<your-git-account>/easa-dxcomponents-documents.git
```
3. setup project NOTE: this will take several minutes 
```shell
cd easa-dxcomponents-offline
npm install
```

## Changes - build/publish to PEGA
Ensure correct ruleset/ruleset version is set in tasks.config.json, target app must be default app of operator 
```shell
npm run buildAllComponents
```
```shell
npm run authenticate
``` 
above creates token valid about 1 hour 
```shell
npm run publish 
```

## Changes - pushing into repo  
1. push into fork repository
```shell
git add ...
```
```shell
git commit -m "commit message"
```
```shell
git push origin main
```
2. create a Pull Request to this repository
