import chalk from "chalk";
import boxen from "boxen";
import figlet from "figlet";
import starWars from "figlet/fonts/Star Wars";

figlet.parseFont("Star Wars", starWars);

export function printBanner() {
  const title = figlet.textSync("TARS", { font: "Star Wars" });
  const panel = boxen(
    chalk.whiteBright("A Small assistant for daily coding tasks\n") +
      chalk.dim("Ready to Use"),
    {
      padding: 1,
      backgroundColor: "black",
    },
  );

  console.log(title);
  console.log(panel);
}
