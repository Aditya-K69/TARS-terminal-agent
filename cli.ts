import { Command } from "commander";

export function createCli() {
  const program = new Command()
    .name("TARS")
    .description(
      "TARS ie, Terminal-Agent for Repos, is a CLI for day-to-day small coding tasks that uses Open AI Agents SDK",
    )
    .version("0.0.1");

  program
    .command("hello")
    .description("Prints Hello, use for testing")
    .action(() => {
      console.log("Hello, I am T.A.R.S");
    });

  program.action(() => {
    program.help();
  });

  return program;
}
