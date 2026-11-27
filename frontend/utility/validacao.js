(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  /** Regras compartilhadas pelos formulários. O servidor também deverá validá-las. */
  function emailError(email) {
    if (!email) return "Informe seu e-mail.";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Digite um e-mail válido.";
    const [name, domain] = email.split("@");
    if (
      name.length > 64 ||
      name.startsWith(".") ||
      name.endsWith(".") ||
      name.includes("..") ||
      !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(name)
    )
      return "Digite um e-mail válido.";
    const labels = domain.split(".");
    if (
      !labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) ||
      labels.at(-1).length < 2 ||
      /^\d+$/.test(labels.at(-1))
    )
      return "Digite um e-mail válido.";
    return "";
  }

  function passwordError(password) {
    if (!password) return "Informe sua senha.";
    if ([...password].length < 8 || !/\p{Lu}/u.test(password) || !/[\p{P}\p{S}]/u.test(password)) {
      return "A senha precisa de pelo menos 8 caracteres, 1 letra maiúscula e 1 caractere especial, como @, # ou !.";
    }
    return "";
  }

  function provisionalPassword() {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const special = "!@#$%&*?";
    const alphabet = upper + lower + digits + special;
    const random = new Uint32Array(1);
    const pick = (size) => {
      const limit = 2 ** 32 - (2 ** 32 % size);
      do crypto.getRandomValues(random); while (random[0] >= limit);
      return random[0] % size;
    };
    const password = [upper[pick(upper.length)], lower[pick(lower.length)], digits[pick(digits.length)], special[pick(special.length)]];
    while (password.length < 16) password.push(alphabet[pick(alphabet.length)]);
    for (let index = password.length - 1; index > 0; index--) {
      const swap = pick(index + 1);
      [password[index], password[swap]] = [password[swap], password[index]];
    }
    return password.join("");
  }

  Object.assign(window.PlanIT, { emailError, passwordError, provisionalPassword });
})();
