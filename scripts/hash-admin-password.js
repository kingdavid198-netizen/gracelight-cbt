const readline = require("node:readline");
const { hashPassword } = require("../admin-auth");

function readHiddenPassword() {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
        return Promise.reject(new Error("Run this script in an interactive terminal."));
    }

    return new Promise((resolve, reject) => {
        readline.emitKeypressEvents(process.stdin);
        process.stdout.write("Admin password (input hidden): ");
        process.stdin.setRawMode(true);
        process.stdin.resume();

        let password = "";
        const finish = (error) => {
            process.stdin.setRawMode(false);
            process.stdin.pause();
            process.stdin.removeListener("keypress", onKeypress);
            process.stdout.write("\n");
            if (error) reject(error);
            else resolve(password);
        };
        const onKeypress = (character, key) => {
            if (key && key.ctrl && key.name === "c") {
                return finish(new Error("Password entry cancelled."));
            }
            if (key && key.name === "return") return finish();
            if (key && key.name === "backspace") {
                password = password.slice(0, -1);
                return;
            }
            if (character && !(key && (key.ctrl || key.meta))) password += character;
        };

        process.stdin.on("keypress", onKeypress);
    });
}

async function main() {
    const password = await readHiddenPassword();
    if (!password) throw new Error("Password must not be empty.");

    const passwordHash = await hashPassword(password);
    process.stdout.write(`ADMIN_PASSWORD_HASH=${passwordHash}\n`);
    process.stdout.write("Generate SESSION_SECRET locally with:\n");
    process.stdout.write("node -e \"process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))\"\n");
    process.stdout.write("Copy both values directly into Render Environment; do not commit them.\n");
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
