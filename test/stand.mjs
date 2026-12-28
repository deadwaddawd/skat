// Startstand fuer die Tests: „ruhig“ ist das normale Aussehen, alte Designs gibt es nur im Testmodus
export const stand = (look = 'ruhig', x = {}) => ({ v: 1, ...x, set: { neu: false, ...x.set }, ...(look === 'ruhig' ? {} : { dev: { on: true, speed: 1, tip: false, ...x.dev, look } }) })
