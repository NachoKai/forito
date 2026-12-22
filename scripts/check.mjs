#!/usr/bin/env node
// scripts/check.mjs
// Run the checks that must pass before a PR. Exit 1 if one or more checks fail.
// Usage: node scripts/check.mjs            run all tests
//        node scripts/check.mjs --changed  run only the tests related to uncommitted changes
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const changed = process.argv.includes('--changed')

const eslintBin = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js')
const tscBin = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc')
const reactScriptsBin = path.join(root, 'node_modules', 'react-scripts', 'bin', 'react-scripts.js')

if (!fs.existsSync(eslintBin) || !fs.existsSync(tscBin) || !fs.existsSync(reactScriptsBin)) {
	console.error('Dependencies are not installed. Run "yarn install" first.')
	process.exit(1)
}

const failures = []

function runCheck(name, args, extraEnv = {}) {
	console.log(`\n=== ${name}`)

	const result = spawnSync(process.execPath, args, {
		cwd: root,
		encoding: 'utf8',
		env: { ...process.env, ...extraEnv },
		maxBuffer: 32 * 1024 * 1024,
		windowsHide: true,
	})

	if (result.stdout) process.stdout.write(result.stdout)
	if (result.stderr) process.stderr.write(result.stderr)
	if (result.error) console.error(result.error.message)
	if (result.status !== 0) failures.push(name)
}

// ESLint runs without --fix so the check never changes files. --quiet hides warnings
// (the repo has many pre-existing warnings, which do not fail lint).
runCheck('lint', [eslintBin, '--quiet', '--ext', '.jsx,.js,.tsx,.ts', 'src'])

runCheck('type-check', [tscBin, '--noEmit', '--skipLibCheck'])

const testArgs = [reactScriptsBin, 'test', '--watchAll=false', '--passWithNoTests']
if (changed) testArgs.push('--onlyChanged')

runCheck('tests', testArgs, { CI: 'true', NODE_ENV: 'test' })

if (failures.length > 0) {
	console.error(`\nFAILED: ${failures.join(' ')}`)
	process.exit(1)
}

console.log('\nAll checks passed')
