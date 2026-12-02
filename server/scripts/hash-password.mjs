import readline from 'node:readline';
import bcrypt from 'bcryptjs';

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.stdoutMuted = true;
    rl._writeToOutput = function writeMuted(str) {
      if (rl.stdoutMuted) {
        rl.output.write('*');
      } else {
        rl.output.write(str);
      }
    };
    process.stdout.write(question);
    rl.question('', (answer) => {
      rl.stdoutMuted = false;
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const password = await promptHidden('Enter admin password to hash: ');
  if (!password || password.length < 8) {
    console.error('Password must be at least 8 characters.');
    process.exit(1);
  }
  const confirm = await promptHidden('Confirm admin password: ');
  if (password !== confirm) {
    console.error('Passwords do not match.');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  console.log('\nAdd this line to your .env file (never commit .env):\n');
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
}

main();
