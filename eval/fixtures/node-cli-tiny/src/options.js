export function parseOptions(args) {
  const options = { indent: 2, sort: false, file: null, help: false }
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === '--help' || arg === '-h') options.help = true
    else if (arg === '--sort') options.sort = true
    else if (arg === '--indent') options.indent = Number(args[++i])
    else if (arg.startsWith('-')) throw new Error(`Unknown option ${arg}`)
    else options.file = arg
  }
  return options
}
