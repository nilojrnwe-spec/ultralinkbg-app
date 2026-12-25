import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { WebView } from 'react-native-webview';

const API_BASE = 'https://ultralinkbg-backend.onrender.com';

const TEST_PROVIDERS = [
  { key: 'fast', label: 'Fast.com', url: 'https://fast.com' },
  { key: 'ookla', label: 'Speedtest (Ookla)', url: 'https://www.speedtest.net' },
];

function formatarCpfCnpj(valor) {
  const d = String(valor || '').replace(/\D/g, '').slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return d
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

export default function App() {
  const [cpfInput, setCpfInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [cliente, setCliente] = useState(null);
  const [filtro, setFiltro] = useState('abertas');

  const [speedModalVisible, setSpeedModalVisible] = useState(false);
  const [provedorIdx, setProvedorIdx] = useState(0);
  const [webviewLoading, setWebviewLoading] = useState(true);

  const provedorAtual = TEST_PROVIDERS[provedorIdx] || TEST_PROVIDERS[0];

  async function consultarCliente() {
    const limpo = cpfInput.replace(/\D/g, '');
    if (limpo.length < 11) {
      setErro('Digite um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.');
      return;
    }

    setLoading(true);
    setErro('');
    setCliente(null);

    try {
      const resp = await fetch(`${API_BASE}/cliente?cpf=${encodeURIComponent(limpo)}`);
      const data = await resp.json();
      if (!resp.ok) {
        setErro(data?.error || 'Não foi possível consultar o assinante.');
      } else {
        setCliente(data);
        const temAberta = (data.faturas || []).some((f) => !f.pago);
        setFiltro(temAberta ? 'abertas' : 'todas');
      }
    } catch {
      setErro('Sem conexão com o servidor UltraLinkBG. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  async function copiarTexto(texto, rotulo) {
    if (!texto) {
      Alert.alert('Indisponível', `${rotulo} não disponível para esta fatura.`);
      return;
    }
    await Clipboard.setStringAsync(texto);
    Alert.alert('Copiado', `${rotulo} copiado para a área de transferência.`);
  }

  async function abrirLink(url) {
    if (!url) {
      Alert.alert('Indisponível', 'Link da fatura não disponível.');
      return;
    }
    const pode = await Linking.canOpenURL(url);
    if (!pode) {
      Alert.alert('Erro', 'Não foi possível abrir o link no navegador.');
      return;
    }
    await Linking.openURL(url);
  }

  function abrirSpeedtestModal() {
    setWebviewLoading(true);
    setSpeedModalVisible(true);
  }

  const faturasFiltradas = useMemo(() => {
    const lista = cliente?.faturas || [];
    if (filtro === 'abertas') return lista.filter((f) => !f.pago);
    if (filtro === 'pagas') return lista.filter((f) => f.pago);
    return lista;
  }, [cliente, filtro]);

  const resumoFaturas = useMemo(() => {
    const lista = cliente?.faturas || [];
    const abertas = lista.filter((f) => !f.pago).length;
    const vencidas = lista.filter((f) => f.vencida).length;
    const proxima = lista.find((f) => !f.pago);
    return { abertas, vencidas, proxima };
  }, [cliente]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0B132B" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.brand}>UltraLinkBG</Text>
            <Text style={styles.subtitle}>Central do Assinante • Faturas e Plano</Text>
          </View>
          <TouchableOpacity style={styles.speedBtn} onPress={abrirSpeedtestModal}>
            <Text style={styles.speedBtnText}>Teste de velocidade</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>CPF ou CNPJ do titular</Text>
          <TextInput
            value={cpfInput}
            onChangeText={(t) => setCpfInput(formatarCpfCnpj(t))}
            placeholder="000.000.000-00"
            placeholderTextColor="#64748B"
            keyboardType="number-pad"
            style={styles.input}
          />
          <TouchableOpacity
            style={[styles.btnPrimary, loading && styles.btnDisabled]}
            onPress={consultarCliente}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnPrimaryText}>Consultar faturas</Text>
            )}
          </TouchableOpacity>
          {erro ? <Text style={styles.errorText}>{erro}</Text> : null}
        </View>

        {cliente ? (
          <>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.clientName}>{cliente.nome}</Text>
                <View
                  style={[
                    styles.badge,
                    cliente.status === 'ativo' ? styles.badgeOk : styles.badgeWarn,
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {cliente.status === 'ativo' ? 'ATIVO' : 'BLOQUEADO'}
                  </Text>
                </View>
              </View>
              <Text style={styles.metaText}>Plano: {cliente.plano}</Text>
              <Text style={styles.metaText}>
                Abertas: {resumoFaturas.abertas} • Vencidas: {resumoFaturas.vencidas}
              </Text>
              {resumoFaturas.proxima ? (
                <Text style={styles.highlightDate}>
                  Próximo vencimento: {resumoFaturas.proxima.vencimento} — R$ {resumoFaturas.proxima.valor}
                </Text>
              ) : null}
            </View>

            <View style={styles.filterRow}>
              {[
                { key: 'abertas', label: 'Em aberto' },
                { key: 'pagas', label: 'Pagas' },
                { key: 'todas', label: 'Todas' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.filterBtn, filtro === tab.key && styles.filterBtnActive]}
                  onPress={() => setFiltro(tab.key)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      filtro === tab.key && styles.filterTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {faturasFiltradas.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.emptyText}>Nenhuma fatura nesta categoria.</Text>
              </View>
            ) : (
              faturasFiltradas.map((fatura) => (
                <View key={String(fatura.id)} style={styles.faturaCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.faturaValor}>R$ {fatura.valor}</Text>
                    <View
                      style={[
                        styles.badge,
                        fatura.pago
                          ? styles.badgeOk
                          : fatura.vencida
                            ? styles.badgeDanger
                            : styles.badgeWarn,
                      ]}
                    >
                      <Text style={styles.badgeText}>{fatura.situacao}</Text>
                    </View>
                  </View>

                  <Text style={styles.faturaVenc}>
                    Vencimento: <Text style={styles.faturaVencBold}>{fatura.vencimento}</Text>
                  </Text>
                  <Text style={styles.faturaRef}>{fatura.referencia}</Text>

                  {!fatura.pago ? (
                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={styles.btnAction}
                        onPress={() => copiarTexto(fatura.pixCopiaCola, 'Código Pix')}
                      >
                        <Text style={styles.btnActionText}>Copiar Pix</Text>
                      </TouchableOpacity>

                      {fatura.linhaDigitavel ? (
                        <TouchableOpacity
                          style={styles.btnSecondary}
                          onPress={() =>
                            copiarTexto(fatura.linhaDigitavel, 'Linha digitável')
                          }
                        >
                          <Text style={styles.btnSecondaryText}>Código barras</Text>
                        </TouchableOpacity>
                      ) : null}

                      {fatura.linkPdf ? (
                        <TouchableOpacity
                          style={styles.btnSecondary}
                          onPress={() => abrirLink(fatura.linkPdf)}
                        >
                          <Text style={styles.btnSecondaryText}>2ª via / Boleto</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </>
        ) : null}
      </ScrollView>

      <Modal
        visible={speedModalVisible}
        animationType="slide"
        onRequestClose={() => setSpeedModalVisible(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Teste de velocidade</Text>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setSpeedModalVisible(false)}
            >
              <Text style={styles.closeBtnText}>Fechar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.providerRow}>
            {TEST_PROVIDERS.map((p, idx) => (
              <TouchableOpacity
                key={p.key}
                style={[styles.providerBtn, idx === provedorIdx && styles.providerBtnActive]}
                onPress={() => {
                  setProvedorIdx(idx);
                  setWebviewLoading(true);
                }}
              >
                <Text
                  style={[
                    styles.providerText,
                    idx === provedorIdx && styles.providerTextActive,
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.webviewWrap}>
            {webviewLoading ? (
              <View style={styles.webviewLoading}>
                <ActivityIndicator size="large" color="#38BDF8" />
                <Text style={styles.loadingLabel}>Carregando {provedorAtual.label}...</Text>
              </View>
            ) : null}
            <WebView
              key={provedorAtual.url}
              source={{ uri: provedorAtual.url }}
              javaScriptEnabled
              domStorageEnabled
              startInLoadingState
              onLoadStart={() => setWebviewLoading(true)}
              onLoadEnd={() => setWebviewLoading(false)}
              style={styles.webview}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0B132B' },
  container: { padding: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  headerTextWrap: { flex: 1 },
  brand: { color: '#FFFFFF', fontSize: 25, fontWeight: '800' },
  subtitle: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  speedBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  speedBtnText: { color: '#38BDF8', fontWeight: '700', fontSize: 12 },
  card: {
    backgroundColor: '#111C3A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  label: { color: '#CBD5E1', fontSize: 13, marginBottom: 8, fontWeight: '600' },
  input: {
    backgroundColor: '#0B132B',
    color: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
  },
  btnPrimary: {
    backgroundColor: '#0EA5E9',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnPrimaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  errorText: { color: '#F87171', marginTop: 10, fontSize: 13 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  clientName: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', flex: 1 },
  metaText: { color: '#CBD5E1', fontSize: 13, marginTop: 6 },
  highlightDate: { color: '#38BDF8', fontSize: 13, fontWeight: '700', marginTop: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeOk: { backgroundColor: '#14532D' },
  badgeWarn: { backgroundColor: '#78350F' },
  badgeDanger: { backgroundColor: '#7F1D1D' },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#111C3A',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  filterBtnActive: { backgroundColor: '#0284C7', borderColor: '#38BDF8' },
  filterText: { color: '#94A3B8', fontWeight: '600', fontSize: 13 },
  filterTextActive: { color: '#FFFFFF' },
  emptyText: { color: '#94A3B8', textAlign: 'center', fontSize: 14 },
  faturaCard: {
    backgroundColor: '#111C3A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  faturaValor: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  faturaVenc: { color: '#CBD5E1', fontSize: 14, marginTop: 8 },
  faturaVencBold: { color: '#FFFFFF', fontWeight: '700' },
  faturaRef: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  btnAction: {
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  btnActionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  btnSecondary: {
    backgroundColor: '#1E293B',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  btnSecondaryText: { color: '#E2E8F0', fontWeight: '600', fontSize: 13 },
  modalSafe: { flex: 1, backgroundColor: '#0B132B' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  modalTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  closeBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  closeBtnText: { color: '#F8FAFC', fontWeight: '700', fontSize: 13 },
  providerRow: { flexDirection: 'row', gap: 8, padding: 12 },
  providerBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#111C3A',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  providerBtnActive: { backgroundColor: '#0284C7', borderColor: '#38BDF8' },
  providerText: { color: '#94A3B8', fontWeight: '600', fontSize: 13 },
  providerTextActive: { color: '#FFFFFF' },
  webviewWrap: { flex: 1, backgroundColor: '#FFFFFF' },
  webview: { flex: 1 },
  webviewLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B132B',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    gap: 10,
  },
  loadingLabel: { color: '#CBD5E1', fontSize: 13 },
});
