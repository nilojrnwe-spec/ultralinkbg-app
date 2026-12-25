import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  Linking,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';

// Substitua pela URL HTTPS do seu backend (nunca coloque o token do MikWeb aqui)
const API_BASE_URL = 'https://SEU-BACKEND.onrender.com';

const CONTATOS = {
  whatsappNumero: '5527995754254',
  whatsappTexto: '(27) 99575-4254',
  email: 'ultralinkbg@gmail.com',
  centralUrl: 'https://ultralinkbxg.mikweb.com.br/',
  speedtestUrl: 'https://fast.com/',
};

export default function App() {
  const [cpf, setCpf] = useState('');
  const [logado, setLogado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [aba, setAba] = useState('boletos');
  const [dadosCliente, setDadosCliente] = useState(null);

  const buscarDados = async (cpfLimpo) => {
    setCarregando(true);
    try {
      const response = await fetch(`${API_BASE_URL}/cliente?cpf=${cpfLimpo}`);
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json?.error || 'Cliente não encontrado.');
      }
      setDadosCliente(json);
      setLogado(true);
    } catch (error) {
      Alert.alert('Erro', error.message || 'Não foi possível carregar seus dados.');
    } finally {
      setCarregando(false);
    }
  };

  const fazerLogin = async () => {
    const cpfLimpo = cpf.replace(/\D/g, '');
    if (cpfLimpo.length < 11) {
      Alert.alert('Atenção', 'Digite um CPF ou CNPJ válido.');
      return;
    }
    await buscarDados(cpfLimpo);
  };

  const copiarCodigo = async (codigo, tipo) => {
    if (!codigo) {
      Alert.alert('Aviso', `${tipo} não disponível nesta fatura.`);
      return;
    }
    await Clipboard.setStringAsync(String(codigo));
    Alert.alert('Copiado!', `${tipo} copiado para a área de transferência.`);
  };

  const abrirWhatsApp = () => {
    const msg = encodeURIComponent('Olá, preciso de atendimento da UltraLinkBG.');
    Linking.openURL(`https://wa.me/${CONTATOS.whatsappNumero}?text=${msg}`);
  };

  const abrirEmail = () => {
    Linking.openURL(`mailto:${CONTATOS.email}?subject=Atendimento%20UltraLinkBG`);
  };

  if (!logado) {
    return (
      <SafeAreaView style={styles.containerLogin}>
        <Text style={styles.logo}>
          UltraLink<Text style={styles.logoDestaque}>BG</Text>
        </Text>
        <Text style={styles.subtitulo}>Central do Assinante</Text>

        <TextInput
          style={styles.input}
          placeholder="Digite seu CPF ou CNPJ"
          placeholderTextColor="#94A3B8"
          keyboardType="numeric"
          value={cpf}
          onChangeText={setCpf}
        />

        <TouchableOpacity
          style={styles.botaoPrincipal}
          onPress={fazerLogin}
          disabled={carregando}
        >
          {carregando ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.textoBotao}>Entrar</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkSecundario} onPress={abrirWhatsApp}>
          <Text style={styles.linkSecundarioTexto}>
            Suporte WhatsApp: {CONTATOS.whatsappTexto}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const cpfAtual = cpf.replace(/\D/g, '');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.boasVindas}>Olá, {dadosCliente?.nome?.split(' ')[0]}</Text>
          <Text style={styles.status}>
            {dadosCliente?.status === 'ativo' ? 'Conexão ativa' : 'Atenção: bloqueado/pendente'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <TouchableOpacity onPress={() => buscarDados(cpfAtual)}>
            <Text style={styles.atualizar}>Atualizar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setLogado(false)}>
            <Text style={styles.sair}>Sair</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabs}>
        {[
          { id: 'boletos', label: 'Boletos/Pix' },
          { id: 'consumo', label: 'Consumo' },
          { id: 'speedtest', label: 'Speedtest' },
          { id: 'contatos', label: 'Contatos' },
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, aba === t.id && styles.tabAtiva]}
            onPress={() => setAba(t.id)}
          >
            <Text style={[styles.tabTexto, aba === t.id && styles.tabTextoAtivo]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {aba === 'boletos' && (
        <FlatList
          data={dadosCliente?.faturas || []}
          keyExtractor={(item, i) => String(item.id ?? i)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <View style={styles.card}>
              <Text style={styles.infoExtra}>Nenhuma fatura encontrada para este CPF/CNPJ.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardLinha}>
                <Text style={styles.cardTitulo}>Venc.: {item.vencimento}</Text>
                <Text style={item.pago ? styles.tagPago : styles.tagAberto}>
                  {item.pago ? 'PAGO' : '2ª VIA / ABERTO'}
                </Text>
              </View>
              <Text style={styles.valor}>R$ {item.valor}</Text>

              {!item.pago && (
                <View style={styles.botoesCard}>
                  <TouchableOpacity
                    style={styles.botaoPix}
                    onPress={() => copiarCodigo(item.pixCopiaCola, 'Pix copia e cola')}
                  >
                    <Text style={styles.textoBotaoMenor}>Pix Copia e Cola</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.botaoBoleto}
                    onPress={() => copiarCodigo(item.linhaDigitavel, 'Linha digitável')}
                  >
                    <Text style={styles.textoBotaoMenor}>Copiar Boleto</Text>
                  </TouchableOpacity>
                  {item.linkPdf ? (
                    <TouchableOpacity
                      style={styles.botaoPdf}
                      onPress={() => Linking.openURL(item.linkPdf)}
                    >
                      <Text style={styles.textoBotaoPdf}>PDF</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}
            </View>
          )}
        />
      )}

      {aba === 'consumo' && (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={styles.card}>
            <Text style={styles.cardTitulo}>Consumo de Banda (Mês Atual)</Text>
            <View style={styles.consumoGrid}>
              <View style={styles.consumoBox}>
                <Text style={styles.consumoLabel}>Download</Text>
                <Text style={styles.consumoValor}>
                  {dadosCliente?.consumo?.download || '0 GB'}
                </Text>
              </View>
              <View style={styles.consumoBox}>
                <Text style={styles.consumoLabel}>Upload</Text>
                <Text style={styles.consumoValor}>
                  {dadosCliente?.consumo?.upload || '0 GB'}
                </Text>
              </View>
            </View>
            <Text style={styles.infoExtra}>
              Plano: {dadosCliente?.plano || 'UltraLinkBG'}
            </Text>
          </View>
        </ScrollView>
      )}

      {aba === 'speedtest' && (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={styles.card}>
            <Text style={styles.cardTitulo}>Teste de Velocidade</Text>
            <Text style={styles.descricaoCard}>
              Para medir a banda real até o aparelho sem travar o app, abra o teste externo.
              Se estiver no Wi-Fi, faça o teste próximo ao roteador.
            </Text>
            <TouchableOpacity
              style={styles.botaoPrincipal}
              onPress={() => Linking.openURL(CONTATOS.speedtestUrl)}
            >
              <Text style={styles.textoBotao}>Iniciar Speedtest (Fast.com)</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {aba === 'contatos' && (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={styles.card}>
            <Text style={styles.cardTitulo}>Contatos UltraLinkBG</Text>
            <Text style={styles.contatoLinha}>WhatsApp: {CONTATOS.whatsappTexto}</Text>
            <Text style={styles.contatoLinha}>E-mail: {CONTATOS.email}</Text>

            <TouchableOpacity style={styles.botaoPix} onPress={abrirWhatsApp}>
              <Text style={styles.textoBotaoCentral}>Chamar no WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.botaoBoleto} onPress={abrirEmail}>
              <Text style={styles.textoBotaoCentral}>Enviar E-mail</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoPdf}
              onPress={() => Linking.openURL(CONTATOS.centralUrl)}
            >
              <Text style={styles.textoBotaoPdfCentral}>Abrir Central Web MikWeb</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  containerLogin: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', padding: 24 },
  logo: { fontSize: 34, fontWeight: 'bold', color: '#FFF', textAlign: 'center' },
  logoDestaque: { color: '#38BDF8' },
  subtitulo: { color: '#94A3B8', textAlign: 'center', marginBottom: 32, fontSize: 16 },
  input: { backgroundColor: '#1E293B', color: '#FFF', padding: 16, borderRadius: 10, fontSize: 16, marginBottom: 16 },
  botaoPrincipal: { backgroundColor: '#0284C7', padding: 16, borderRadius: 10, alignItems: 'center' },
  textoBotao: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  linkSecundario: { marginTop: 20, alignItems: 'center' },
  linkSecundarioTexto: { color: '#38BDF8', fontSize: 14 },
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: { backgroundColor: '#0F172A', padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  boasVindas: { color: '#FFF', fontSize: 19, fontWeight: 'bold' },
  status: { color: '#CBD5E1', marginTop: 3, fontSize: 13 },
  atualizar: { color: '#38BDF8', fontWeight: 'bold' },
  sair: { color: '#F87171', fontWeight: 'bold' },
  tabs: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tab: { flex: 1, paddingVertical: 13, alignItems: 'center' },
  tabAtiva: { borderBottomWidth: 3, borderBottomColor: '#0284C7' },
  tabTexto: { color: '#64748B', fontWeight: '600', fontSize: 12 },
  tabTextoAtivo: { color: '#0284C7' },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 2 },
  cardLinha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitulo: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  descricaoCard: { color: '#475569', marginTop: 8, marginBottom: 14, lineHeight: 20 },
  tagPago: { backgroundColor: '#DCFCE7', color: '#166534', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, fontSize: 11, fontWeight: 'bold' },
  tagAberto: { backgroundColor: '#FEF3C7', color: '#92400E', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, fontSize: 11, fontWeight: 'bold' },
  valor: { fontSize: 24, fontWeight: 'bold', color: '#0F172A', marginVertical: 10 },
  botoesCard: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  botaoPix: { backgroundColor: '#10B981', padding: 11, borderRadius: 8, marginTop: 10 },
  botaoBoleto: { backgroundColor: '#0284C7', padding: 11, borderRadius: 8, marginTop: 10 },
  botaoPdf: { borderWidth: 1, borderColor: '#0284C7', padding: 11, borderRadius: 8, marginTop: 10 },
  textoBotaoMenor: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  textoBotaoPdf: { color: '#0284C7', fontWeight: 'bold', fontSize: 13 },
  textoBotaoCentral: { color: '#FFF', fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
  textoBotaoPdfCentral: { color: '#0284C7', fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
  consumoGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  consumoBox: { backgroundColor: '#F8FAFC', padding: 16, borderRadius: 10, width: '48%', alignItems: 'center' },
  consumoLabel: { color: '#64748B', fontSize: 13 },
  consumoValor: { fontSize: 21, fontWeight: 'bold', color: '#0284C7', marginTop: 4 },
  infoExtra: { marginTop: 14, color: '#64748B', fontSize: 13, textAlign: 'center' },
  contatoLinha: { color: '#334155', fontSize: 15, marginTop: 8 },
});
