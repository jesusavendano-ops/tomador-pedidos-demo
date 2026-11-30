// Arma la demo protegida con contraseña para GitHub Pages.
// 1) vite build --mode demo  → dist-demo/index.html (un solo archivo)
// 2) staticrypt (AES-256)    → deploy/index.html (sin contraseña no se lee nada)
// La contraseña vive en .demo-password (no se sube a git). Si no existe, se crea una.
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { randomInt } from 'node:crypto'

const PW_FILE = '.demo-password'
if (!existsSync(PW_FILE)) {
  const words = ['flux', 'tienda', 'saldo', 'recarga', 'pedido', 'panama', 'cuenta', 'venta']
  const pw = `${words[randomInt(words.length)]}-${words[randomInt(words.length)]}-${randomInt(1000, 9999)}`
  writeFileSync(PW_FILE, pw + '\n')
  console.log(`Contraseña nueva guardada en ${PW_FILE}`)
}
const password = readFileSync(PW_FILE, 'utf8').trim()

execSync('npx vite build --mode demo', { stdio: 'inherit' })
mkdirSync('deploy', { recursive: true })
const args = [
  'npx staticrypt dist-demo/index.html', '-d deploy', '--short', '--remember 7',
  '--template-title "Mi Flux POS · Demo"',
  '--template-instructions "Prototipo privado. Escribe la contraseña que te compartieron."',
  '--template-placeholder "Contraseña"', '--template-button "Entrar"',
  '--template-error "Esa contraseña no es. Revisa y prueba otra vez."',
  '--template-remember "Recordarme 7 días"',
  '--template-color-primary "#0B2545"', '--template-color-secondary "#FAFAF8"',
]
execSync(args.join(' '), { stdio: 'inherit', env: { ...process.env, STATICRYPT_PASSWORD: password } })
writeFileSync('deploy/.nojekyll', '')
console.log('Listo: deploy/index.html cifrado')
