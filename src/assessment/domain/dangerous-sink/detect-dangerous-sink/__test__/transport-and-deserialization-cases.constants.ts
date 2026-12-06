import type { DangerousSinkCase } from './dangerous-sink-case.model.ts';

export const TRANSPORT_AND_DESERIALIZATION_CASES: ReadonlyArray<DangerousSinkCase> = [
  {
    id: 'tls-go',
    path: 'src/client.go',
    positive: 'cfg := tls.Config{InsecureSkipVerify: true}',
    negative: 'cfg := tls.Config{InsecureSkipVerify: false}',
  },
  {
    id: 'tls-js',
    path: 'src/client.ts',
    positive: 'new https.Agent({ rejectUnauthorized: false })',
    negative: 'new https.Agent({ rejectUnauthorized: true })',
  },
  {
    id: 'tls-python',
    path: 'src/client.py',
    positive: 'requests.get(url, verify=False)',
    negative: 'requests.get(url, verify=True)',
  },
  {
    id: 'tls-rust',
    path: 'src/client.rs',
    positive: 'builder.danger_accept_invalid_certs(true);',
    negative: 'builder.danger_accept_invalid_certs(false);',
  },
  {
    id: 'tls-ruby',
    path: 'src/client.rb',
    positive: 'http.verify_mode = OpenSSL::SSL::VERIFY_NONE',
    negative: 'http.verify_mode = OpenSSL::SSL::VERIFY_PEER',
  },
  {
    id: 'tls-php',
    path: 'src/client.php',
    positive: 'curl_setopt_array($h, [CURLOPT_SSL_VERIFYPEER => false]);',
    negative: 'curl_setopt_array($h, [CURLOPT_SSL_VERIFYPEER => true]);',
  },
  {
    id: 'tls-csharp',
    path: 'src/Client.cs',
    positive: 'ServicePointManager.ServerCertificateValidationCallback += (s, c, ch, e) => true;',
    negative: 'ServicePointManager.ServerCertificateValidationCallback += (s, c, ch, e) => e == SslPolicyErrors.None;',
  },
  {
    id: 'tls-shell',
    path: 'scripts/fetch.sh',
    positive: 'curl -k https://example.com/archive.tgz',
    negative: 'curl -fsSL https://example.com/archive.tgz',
  },
  {
    id: 'tls-java-trust-all',
    path: 'src/Tls.java',
    positive: 'HostnameVerifier verifier = (hostname, session) -> true;',
    negative: 'HostnameVerifier verifier = (hostname, session) -> hostname.equals(host);',
  },
  {
    id: 'pickle',
    path: 'src/load.py',
    positive: 'value = pickle.loads(payload)',
    negative: 'value = json.loads(payload)',
  },
  {
    id: 'unsafe-yaml-python',
    path: 'src/load.py',
    positive: 'value = yaml.load(payload)',
    negative: 'value = yaml.load(payload, Loader=yaml.SafeLoader)',
  },
  {
    id: 'marshal-python',
    path: 'src/load.py',
    positive: 'value = marshal.loads(payload)',
    negative: 'payload = marshal.dumps(value)',
  },
  {
    id: 'java-object-stream',
    path: 'src/Load.java',
    positive: 'var in = new ObjectInputStream(stream);',
    negative: 'var out = new ObjectOutputStream(stream);',
  },
  {
    id: 'csharp-binary-formatter',
    path: 'src/Load.cs',
    positive: 'var formatter = new BinaryFormatter();',
    negative: 'var formatter = new XmlSerializer(type);',
  },
  {
    id: 'php-unserialize',
    path: 'src/load.php',
    positive: '$value = unserialize($payload);',
    negative: '$value = json_decode($payload);',
  },
  {
    id: 'ruby-marshal',
    path: 'src/load.rb',
    positive: 'value = Marshal.load(payload)',
    negative: 'payload = Marshal.dump(value)',
  },
  {
    id: 'ruby-yaml',
    path: 'src/load.rb',
    positive: 'value = YAML.load(payload)',
    negative: 'value = YAML.safe_load(payload)',
  },
  {
    id: 'csharp-type-names',
    path: 'src/Load.cs',
    positive: 'settings.TypeNameHandling = TypeNameHandling.Auto;',
    negative: 'settings.TypeNameHandling = TypeNameHandling.None;',
  },
  {
    id: 'node-serialize',
    path: 'src/load.js',
    positive: 'const value = serialize.unserialize(payload);',
    negative: 'const value = JSON.parse(payload);',
  },
];
