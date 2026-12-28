import { getAuth, signOut } from '@react-native-firebase/auth';

/** No app publicado, o token e os dados de saúde só saem por HTTPS. */
function enderecoDaApi() {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!__DEV__ && !url?.startsWith('https://'))
    throw new Error('A API precisa de HTTPS');
  return url;
}

async function enviar(path: string, init: RequestInit, forceRefresh: boolean) {
  const endereco = enderecoDaApi();
  const user = getAuth().currentUser;
  if (!user) throw new Error('Sem sessão');

  const token = await user.getIdToken(forceRefresh);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  return fetch(`${endereco}${path}`, {
    ...init,
    headers,
  });
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const resposta = await enviar(path, init, false);
  if (resposta.status !== 401) return resposta;

  const segunda = await enviar(path, init, true);
  if (segunda.status !== 401) return segunda;

  await signOut(getAuth());
  throw new Error('Sessão expirada');
}
