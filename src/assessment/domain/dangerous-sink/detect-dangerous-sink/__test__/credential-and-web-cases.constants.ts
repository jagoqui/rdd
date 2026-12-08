import type { DangerousSinkCase } from './dangerous-sink-case.model.ts';

export const CREDENTIAL_AND_WEB_CASES: ReadonlyArray<DangerousSinkCase> = [
  {
    id: 'weak-credential-hash',
    path: 'src/auth.py',
    positive: 'digest = hashlib.md5(password).hexdigest()',
    negative: 'digest = hashlib.md5(file_bytes).hexdigest()',
  },
  {
    id: 'credentialed-wildcard-cors',
    path: 'src/server.js',
    positive:
      "res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Credentials', 'true')",
    negative: "res.setHeader('Access-Control-Allow-Origin', '*')",
  },
  {
    id: 'world-writable-api',
    path: 'src/files.go',
    positive: 'os.Chmod(name, 0o777)',
    negative: 'os.Chmod(name, 0o755)',
  },
  { id: 'world-writable-shell', path: 'scripts/setup.sh', positive: 'chmod -R 777 /data', negative: 'chmod 755 /data' },
  {
    id: 'jwt-python-bypass',
    path: 'src/auth.py',
    positive: 'jwt.decode(token, options={"verify_signature": False})',
    negative: 'jwt.decode(token, key, algorithms=["HS256"])',
  },
  {
    id: 'jwt-go-unverified',
    path: 'src/auth.go',
    positive: 'parser.ParseUnverified(token, claims)',
    negative: 'parser.Parse(token, keyFunc)',
  },
  {
    id: 'jwt-java-unsecured',
    path: 'src/Auth.java',
    positive: 'Jwts.parser().build().parseUnsecuredClaims(token);',
    negative: 'Jwts.parser().build().parseSignedClaims(token);',
  },
  { id: 'csrf-python', path: 'src/views.py', positive: '@csrf_exempt', negative: 'WTF_CSRF_ENABLED = True' },
  {
    id: 'csrf-spring',
    path: 'src/Web.java',
    positive: 'http.csrf().disable();',
    negative: 'http.csrf().ignoringRequestMatchers("/hook");',
  },
  {
    id: 'csrf-rails',
    path: 'src/web.rb',
    positive: 'skip_before_action :verify_authenticity_token',
    negative: 'before_action :verify_authenticity_token',
  },
  {
    id: 'csrf-config',
    path: 'src/web.ts',
    positive: 'app.use(session({ csrf: false }));',
    negative: 'app.use(session({ csrf: true }));',
  },
  {
    id: 'csrf-csharp',
    path: 'src/Web.cs',
    positive: '[IgnoreAntiforgeryToken]',
    negative: '[ValidateAntiForgeryToken]',
  },
  {
    id: 'xxe-python',
    path: 'src/xml.py',
    positive: 'etree.XMLParser(resolve_entities=True)',
    negative: 'etree.XMLParser(resolve_entities=False)',
  },
  {
    id: 'xxe-java',
    path: 'src/Xml.java',
    positive: 'factory.setExpandEntityReferences(true);',
    negative: 'factory.setExpandEntityReferences(false);',
  },
  {
    id: 'xxe-php',
    path: 'src/xml.php',
    positive: '$doc->loadXML($xml, LIBXML_NOENT);',
    negative: '$doc->loadXML($xml);',
  },
  {
    id: 'xxe-csharp',
    path: 'src/Xml.cs',
    positive: 'settings.DtdProcessing = DtdProcessing.Parse;',
    negative: 'settings.DtdProcessing = DtdProcessing.Prohibit;',
  },
];
