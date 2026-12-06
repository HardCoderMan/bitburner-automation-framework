/** @param {NS} ns */
export async function main(ns) {
    const [target, action, delay = 0] = ns.args;
    const options = { additionalMsec: Math.max(0, Number(delay)) };
    if (action === "hack") await ns.hack(String(target), options);
    else if (action === "grow") await ns.grow(String(target), options);
    else if (action === "weaken") await ns.weaken(String(target), options);
}