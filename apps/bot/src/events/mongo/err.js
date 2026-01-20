const chalk = require("chalk");

module.exports = {
    name: "err",
    execute(err) {
        console.log(
            chalk.red("An error occured with the database conected:\n${err}")
        );
    },
};