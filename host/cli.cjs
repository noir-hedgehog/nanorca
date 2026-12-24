// Run the bundled CLI with an argument vector delivered over a private pipe.
// No text from pages or conversations is placed on the command line.
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(process.execPath, '../..')
process.env.ORCA_SLIM_SERVER = '1'
process.env.ORCA_SLIM_DESKTOP = '1'
process.env.ORCA_USER_DATA_PATH = path.join(process.env.HOME, 'Library/Application Support/orca-slim')
process.env.ORCA_CLI_COMMAND = path.join(root, 'Resources/bin/orca')
const args = JSON.parse(fs.readFileSync(0, 'utf8'))
require(path.join(root, 'Resources/app.asar.unpacked/out/cli/cli-main.js')).runCliExecutable(
  args,
  process.cwd(),
)
