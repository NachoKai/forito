// .opencode/plugins/agent-checks/index.js
// OpenCode plugin for this repository:
// - formats a file with Prettier right after the agent edits or writes it
// - when a session finishes a turn with changed source files, runs
//   scripts/check.mjs --changed and sends failures back to the agent (up to 3 retries)
//
// Agents that do not run OpenCode rely on AGENTS.md and the pre-push hook instead.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const FORMAT_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.scss', '.css', '.json'])
const EDIT_TOOLS = new Set(['edit', 'write', 'patch', 'apply_patch', 'multi_edit', 'multiedit'])
const SOURCE_GLOBS = ['*.js', '*.jsx', '*.ts', '*.tsx', '*.json']
const MAX_TRIES = 3
const TAIL_LINES = 80
const MAX_OUTPUT_CHARS = 8000
const CHECK_TIMEOUT_MS = 300_000
const DEBOUNCE_MS = 750

function run(command, args, options = {}) {
	return new Promise(resolve => {
		let output = ''
		let settled = false
		let child
		let timer

		const finish = result => {
			if (settled) return
			settled = true
			if (timer) clearTimeout(timer)
			resolve(result)
		}

		try {
			child = spawn(command, args, {
				cwd: options.cwd,
				env: options.env,
				windowsHide: true,
				stdio: ['ignore', 'pipe', 'pipe'],
			})
		} catch (error) {
			resolve({ code: 1, output: String(error) })
			return
		}

		if (options.timeout) {
			timer = setTimeout(() => {
				try {
					child.kill()
				} catch {}
				finish({ code: 124, output: `${output}\nTimed out after ${options.timeout}ms` })
			}, options.timeout)
		}

		child.stdout.on('data', data => {
			output += data
		})
		child.stderr.on('data', data => {
			output += data
		})
		child.on('error', error => {
			finish({ code: 1, output: `${output}\n${error}` })
		})
		child.on('close', code => {
			finish({ code: typeof code === 'number' ? code : 1, output })
		})
	})
}

function normalizeDir(dir) {
	const resolved = path.resolve(dir)
	return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function isInsideRoot(root, target) {
	const relative = path.relative(root, target)
	return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
}

async function formatFile(root, filePath) {
	if (typeof filePath !== 'string' || filePath.length === 0) return

	const resolved = path.resolve(root, filePath)
	if (!isInsideRoot(root, resolved)) return

	const relative = path.relative(root, resolved).split(path.sep)
	if (relative.includes('node_modules') || relative.includes('.git')) return
	if (!FORMAT_EXTENSIONS.has(path.extname(resolved).toLowerCase())) return

	const prettierBin = path.join(root, 'node_modules', 'prettier', 'bin-prettier.js')
	if (!fs.existsSync(prettierBin) || !fs.existsSync(resolved)) return

	await run(process.execPath, [prettierBin, '--write', resolved], {
		cwd: root,
		timeout: 20_000,
	})
}

async function hasSourceChanges(root) {
	const result = await run(
		'git',
		['status', '--porcelain', '-uall', '--', ...SOURCE_GLOBS],
		{ cwd: root, timeout: 20_000 }
	)

	return result.code === 0 && result.output.trim().length > 0
}

function failureMessage(output) {
	const lines = output.trimEnd().split(/\r?\n/)
	return lines.slice(-TAIL_LINES).join('\n').slice(-MAX_OUTPUT_CHARS)
}

export default {
	id: 'forito-agent-checks',
	async setup(ctx) {
		const root = ctx.location.directory
		const pending = new Map()
		const checking = new Set()
		const tries = new Map()
		const controller = new AbortController()

		await ctx.tool.hook('execute.after', async event => {
			if (event.status !== 'completed') return
			if (!EDIT_TOOLS.has(event.tool)) return

			const input = event.input || {}
			const filePath = input.path || input.filePath || input.file_path
			await formatFile(root, filePath)
		})

		const runChecks = async sessionID => {
			if (checking.has(sessionID)) return
			checking.add(sessionID)

			try {
				const session = await ctx.session.get({ sessionID })
				const sessionDir = session?.location?.directory || session?.data?.location?.directory
				if (!sessionDir || normalizeDir(sessionDir) !== normalizeDir(root)) return
				if (session?.parentID || session?.data?.parentID) return
				if (!(await hasSourceChanges(root))) {
					tries.delete(sessionID)
					return
				}

				const result = await run(
					process.execPath,
					[path.join(root, 'scripts', 'check.mjs'), '--changed'],
					{ cwd: root, timeout: CHECK_TIMEOUT_MS }
				)

				if (result.code === 0) {
					tries.delete(sessionID)
					return
				}

				const attempt = (tries.get(sessionID) || 0) + 1
				if (attempt > MAX_TRIES) {
					tries.delete(sessionID)
					console.warn('[agent-checks] scripts/check.mjs still fails after three retries')
					return
				}
				tries.set(sessionID, attempt)

				const text = [
					'[automated check] scripts/check.mjs failed after your last change:',
					'',
					failureMessage(result.output),
					'',
					'Fix the failures, then finish. If a check is wrong or you cannot reach something, do not work around it. Say what blocks you.',
				].join('\n')

				await ctx.session.prompt({ sessionID, text })
			} catch (error) {
				console.error('[agent-checks] failed to run checks:', error)
			} finally {
				checking.delete(sessionID)
			}
		}

		const schedule = sessionID => {
			const previous = pending.get(sessionID)
			if (previous) clearTimeout(previous)

			const timer = setTimeout(() => {
				pending.delete(sessionID)
				void runChecks(sessionID)
			}, DEBOUNCE_MS)

			pending.set(sessionID, timer)
		}

		void (async () => {
			try {
				for await (const event of ctx.event.subscribe({
					signal: controller.signal,
					types: ['session.idle', 'session.execution.succeeded'],
				})) {
					const sessionID = event.data?.sessionID
					if (sessionID) schedule(sessionID)
				}
			} catch (error) {
				if (!controller.signal.aborted) {
					console.error('[agent-checks] event subscription stopped:', error)
				}
			}
		})()

		return () => {
			controller.abort()
			for (const timer of pending.values()) clearTimeout(timer)
			pending.clear()
		}
	},
}
