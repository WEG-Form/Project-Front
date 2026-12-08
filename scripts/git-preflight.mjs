import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const expected = {
  login: 'Ana-bo-Ribeiro',
  name: 'Ana Beatriz Oliveira Ribeiro',
  email: 'ana.bia.oli.ribeiro@gmail.com',
  remote: 'https://github.com/WEG-Form/Project-Front.git',
}

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  }).trim()
}

function config(key) {
  return run('git', ['config', '--local', '--get', key])
}

function identity(key) {
  const value = run('git', ['var', key])
  const match = /^(.*) <([^<>]+)> \d+ [+-]\d{4}$/.exec(value)
  if (!match) throw new Error(`Could not parse ${key}.`)
  return { name: match[1], email: match[2] }
}

function fail(message) {
  console.error(`FORM Git preflight blocked: ${message}`)
  process.exit(1)
}

try {
  if (config('user.name') !== expected.name)
    fail('local user.name must match Ana Beatriz Oliveira Ribeiro.')
  if (config('user.email') !== expected.email)
    fail('local user.email does not match the supplied verified address.')
  if (config('user.useConfigOnly') !== 'true')
    fail('local user.useConfigOnly must be true.')

  for (const key of ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT']) {
    const actual = identity(key)
    if (actual.name !== expected.name || actual.email !== expected.email)
      fail(`${key} does not resolve to the configured Ana identity.`)
  }

  if (run('git', ['remote', 'get-url', 'origin']) !== expected.remote)
    fail('origin does not match the authorized Project-Front repository.')
  if (run('git', ['remote', 'get-url', '--push', 'origin']) !== expected.remote)
    fail(
      'origin push URL does not match the authorized Project-Front repository.',
    )

  const branch = run('git', ['branch', '--show-current'])
  if (
    !['main'].includes(branch) &&
    !/^(feature|fix|refactor|experiment)\/.+/.test(branch)
  )
    fail(`branch '${branch}' is outside the approved branch patterns.`)

  const login = run('gh', ['api', 'user', '--jq', '.login'])
  if (login !== expected.login)
    fail(`GitHub API authenticated '${login}', expected '${expected.login}'.`)
  const repository = JSON.parse(
    run('gh', [
      'api',
      'repos/WEG-Form/Project-Front',
      '--jq',
      '{visibility, push: .permissions.push}',
    ]),
  )
  const publicOriginAuthorized =
    run('git', [
      'config',
      '--local',
      '--type=bool',
      '--default',
      'false',
      '--get',
      'form.allowPublicOrigin',
    ]) === 'true'
  if (
    repository.visibility !== 'private' &&
    !(repository.visibility === 'public' && publicOriginAuthorized)
  )
    fail(
      'the remote visibility requires explicit repository-local authorization.',
    )
  if (repository.push !== true)
    fail(
      'the authenticated account does not have push permission on Project-Front.',
    )
  const verifiedEmails = run('gh', [
    'api',
    'user/emails',
    '--paginate',
    '--jq',
    '.[] | select(.verified) | .email',
  ]).split(/\r?\n/)
  if (!verifiedEmails.includes(expected.email))
    fail(
      'the configured email is not listed as verified on the authenticated GitHub account; authorize the user:email scope and verify it in account settings.',
    )

  if (process.argv[2] === 'push') {
    const updates = readFileSync(0, 'utf8')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
    for (const line of updates) {
      const [localRef, localSha, remoteRef, remoteSha] = line.split(/\s+/)
      if (!localRef || !localSha || !remoteRef || !remoteSha)
        fail('could not parse a proposed push update.')
      if (localSha === '0'.repeat(localSha.length))
        fail(`deleting remote ref '${remoteRef}' is prohibited.`)
      if (remoteSha !== '0'.repeat(remoteSha.length)) {
        const ancestry = spawnSync(
          'git',
          ['merge-base', '--is-ancestor', remoteSha, localSha],
          { stdio: 'ignore' },
        )
        if (ancestry.status !== 0)
          fail(`non-fast-forward update to '${remoteRef}' is prohibited.`)
      }
    }
  }

  console.log(
    `FORM Git preflight passed for ${expected.login} on ${expected.remote}.`,
  )
} catch (error) {
  fail(error.stderr?.toString().trim() || error.message)
}
