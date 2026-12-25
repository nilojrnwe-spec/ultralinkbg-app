import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Clipboard,
  Linking,
  ScrollView,
  ActivityIndicator,
  Modal,
  ImageBackground,
  StyleSheet,
} from "react-native";
import { WebView } from "react-native-webview";

const API_CLIENTE = "https://ultralinkbg-backend.onrender.com/cliente";
const URL_VELOCIDADE = "https://fast.com/";
const WHATSAPP = "5527995754254";
const LOGO_FUNDO = require("./Gemini_Generated_Image_rxv4vcrxv4vcrxv4.png");

const soDigitos = (v) => (v || "").replace(/\D/g, "").slice(0, 14);
const fmtCpfCnpj = (d) => {
  if (d.length <= 11) {
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
    if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }
  return d;
};
const linhaValida = (linha) =>
  Boolean(linha && String(linha).trim() && !String(linha).includes("*"));

export default function App() {
  const [aba, setAba] = useState("faturas");
  const [doc, setDoc] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [cliente, setCliente] = useState(null);
  const [faturas, setFaturas] = useState([]);
  const [pixAtivo, setPixAtivo] = useState("");
  const [linhaAtiva, setLinhaAtiva] = useState("");
  const [copiado, setCopiado] = useState("");
  const [pdfModal, setPdfModal] = useState({ visivel: false, url: "", titulo: "" });

  const copiar = (txt, label) => {
    const v = (txt || "").trim();
    if (!v) return setCopiado(`Sem ${label}`);
    Clipboard.setString(v);
    setCopiado(`${label} copiado`);
    setTimeout(() => setCopiado(""), 2500);
  };

  const buscar = async () => {
    const d = soDigitos(doc);
    setErro("");
    if (d.length < 11) return setErro("Digite um CPF válido.");
    setLoading(true);
    try {
      const r = await fetch(`${API_CLIENTE}?cpf=${d}`);
      const j = await r.json();
      if (!r.ok) {
        setCliente(null);
        setFaturas([]);
        setPixAtivo("");
        setLinhaAtiva("");
        setErro(j?.error || "Assinante não encontrado.");
        return;
      }

      const lista = Array.isArray(j.faturas) ? j.faturas : [];
      setCliente({
        nome: j.nome || "Assinante",
        plano: j.plano || "",
        status: j.status || "",
      });
      setFaturas(lista);

      const aberta = lista.find((f) => !f.pago) || lista[0] || {};
      setPixAtivo(aberta.pixCopiaECola || "");
      setLinhaAtiva(linhaValida(aberta.linhaDigitavel) ? aberta.linhaDigitavel : "");

      if (!lista.length) setErro("Nenhuma fatura encontrada para este CPF.");
    } catch {
      setErro("Não foi possível conectar ao servidor da UltraLinkBG.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.tela}>
      <View style={s.topo}>
        <Text style={s.marca}>UltraLinkBG</Text>
        {copiado ? <Text style={s.tag}>{copiado}</Text> : null}
      </View>

      {aba === "faturas" && (
        <ImageBackground
          source={LOGO_FUNDO}
          style={s.flex}
          imageStyle={s.fundoLogoImg}
          resizeMode="contain"
        >
          <View style={s.veudefundo}>
            <ScrollView contentContainerStyle={s.box}>
              <Text style={s.h1}>Login</Text>
              <View style={s.row}>
                <TextInput
                  style={[s.in, s.flex]}
                  value={fmtCpfCnpj(doc)}
                  onChangeText={(t) => setDoc(soDigitos(t))}
                  placeholder="Digite o CPF do cliente"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                />
                <TouchableOpacity style={s.btnDark} onPress={buscar}>
                  <Text style={s.txt}>Buscar</Text>
                </TouchableOpacity>
              </View>

              {loading && <ActivityIndicator color="#15803d" />}
              {erro ? <Text style={s.err}>{erro}</Text> : null}

              {cliente && (
                <View style={s.card}>
                  <Text style={s.bold}>{cliente.nome}</Text>
                  {cliente.plano ? <Text style={s.sub}>Plano: {cliente.plano}</Text> : null}
                  {cliente.status ? <Text style={s.sub}>Status: {cliente.status}</Text> : null}
                </View>
              )}

              {pixAtivo ? (
                <>
                  <Text style={s.lbl}>Pix copia e cola</Text>
                  <TextInput
                    style={[s.in, s.area]}
                    value={pixAtivo}
                    onChangeText={setPixAtivo}
                    multiline
                  />
                  <TouchableOpacity
                    style={s.btnGreen}
                    onPress={() => copiar(pixAtivo, "Pix")}
                  >
                    <Text style={s.txt}>Copiar código Pix</Text>
                  </TouchableOpacity>
                </>
              ) : null}

              {linhaAtiva ? (
                <>
                  <Text style={s.lbl}>Linha digitável</Text>
                  <TextInput style={s.in} value={linhaAtiva} onChangeText={setLinhaAtiva} />
                  <TouchableOpacity
                    style={s.btnBlue}
                    onPress={() => copiar(linhaAtiva, "Boleto")}
                  >
                    <Text style={s.txt}>Copiar linha digitável</Text>
                  </TouchableOpacity>
                </>
              ) : null}

              {faturas.map((f, i) => {
                const temLinha = linhaValida(f.linhaDigitavel);
                return (
                  <View key={String(f.id ?? i)} style={s.card}>
                    <Text style={s.bold}>
                      Venc.: {f.vencimento || "--/--/----"} • R$ {f.valor || "0,00"}
                    </Text>
                    <Text style={s.sub}>
                      {f.referencia || "Mensalidade"} •{" "}
                      {f.situacao || (f.pago ? "Pago" : "Em Aberto")}
                    </Text>
                    {f.pixCopiaECola ? (
                      <Text style={s.sub} numberOfLines={2}>
                        Pix: {f.pixCopiaECola}
                      </Text>
                    ) : null}
                    <View style={s.row}>
                      {f.pixCopiaECola ? (
                        <TouchableOpacity
                          style={[s.btnGreen, s.flex]}
                          onPress={() => {
                            setPixAtivo(f.pixCopiaECola);
                            copiar(f.pixCopiaECola, "Pix");
                          }}
                        >
                          <Text style={s.txt}>Copiar Pix</Text>
                        </TouchableOpacity>
                      ) : null}
                      {temLinha ? (
                        <TouchableOpacity
                          style={[s.btnBlue, s.flex]}
                          onPress={() => {
                            setLinhaAtiva(f.linhaDigitavel);
                            copiar(f.linhaDigitavel, "Boleto");
                          }}
                        >
                          <Text style={s.txt}>Copiar Boleto</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {f.linkPdf ? (
                      <TouchableOpacity
                        style={s.btnOutline}
                        onPress={() =>
                          setPdfModal({
                            visivel: true,
                            url: f.linkPdf,
                            titulo: `2.ª via • ${f.vencimento || "Fatura"}`,
                          })
                        }
                      >
                        <Text style={s.txtDark}>Ver 2.ª via no app</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </ImageBackground>
      )}

      {aba === "speedtest" && (
        <WebView
          source={{ uri: URL_VELOCIDADE }}
          style={s.flex}
          javaScriptEnabled
          domStorageEnabled
        />
      )}

      {aba === "suporte" && (
        <ImageBackground
          source={LOGO_FUNDO}
          style={s.flex}
          imageStyle={s.fundoLogoImg}
          resizeMode="contain"
        >
          <View style={s.veudefundo}>
            <ScrollView contentContainerStyle={s.box}>
              <Text style={s.h1}>Suporte</Text>
              <View style={s.card}>
                <Text style={s.bold}>UltraLinkBG</Text>
                <Text style={s.sub}>WhatsApp: +55 (27) 99575-4254</Text>
                <Text style={s.sub}>Baixo Guandu - ES</Text>
              </View>
              <TouchableOpacity
                style={s.btnGreen}
                onPress={() =>
                  Linking.openURL(
                    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
                      `Olá UltraLinkBG, preciso de suporte. CPF: ${fmtCpfCnpj(doc)}`
                    )}`
                  )
                }
              >
                <Text style={s.txt}>Chamar no WhatsApp</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </ImageBackground>
      )}

      <Modal
        visible={pdfModal.visivel}
        animationType="slide"
        onRequestClose={() => setPdfModal({ visivel: false, url: "", titulo: "" })}
      >
        <SafeAreaView style={s.tela}>
          <View style={s.topo}>
            <Text style={s.marca} numberOfLines={1}>
              {pdfModal.titulo || "2.ª via"}
            </Text>
            <TouchableOpacity
              onPress={() => setPdfModal({ visivel: false, url: "", titulo: "" })}
            >
              <Text style={s.txt}>Fechar</Text>
            </TouchableOpacity>
          </View>
          {pdfModal.url ? (
            <WebView
              source={{ uri: pdfModal.url }}
              style={s.flex}
              javaScriptEnabled
              domStorageEnabled
            />
          ) : null}
        </SafeAreaView>
      </Modal>

      <View style={s.tabs}>
        {[
          ["faturas", "Login"],
          ["speedtest", "Speedtest"],
          ["suporte", "Suporte"],
        ].map(([k, l]) => (
          <TouchableOpacity key={k} style={s.flex} onPress={() => setAba(k)}>
            <Text style={[s.tabTxt, aba === k && s.tabOn]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#0f172a" },
  flex: { flex: 1 },
  fundoLogoImg: { opacity: 0.55 },
  veudefundo: { flex: 1, backgroundColor: "rgba(248, 250, 252, 0.38)" },
  topo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    backgroundColor: "#1e293b",
  },
  marca: { color: "#fff", fontSize: 18, fontWeight: "700", flex: 1, marginRight: 10 },
  tag: {
    backgroundColor: "#15803d",
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  box: { padding: 16, gap: 10, flexGrow: 1 },
  h1: { fontSize: 20, fontWeight: "700", color: "#0f172a" },
  lbl: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  row: { flexDirection: "row", gap: 8 },
  in: {
    borderWidth: 1,
    borderColor: "#94a3b8",
    borderRadius: 8,
    padding: 11,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    color: "#0f172a",
  },
  area: { minHeight: 85, textAlignVertical: "top" },
  err: { color: "#b91c1c", fontSize: 13 },
  btnDark: {
    backgroundColor: "#0f172a",
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  btnGreen: {
    backgroundColor: "#15803d",
    borderRadius: 8,
    padding: 13,
    alignItems: "center",
  },
  btnBlue: {
    backgroundColor: "#1d4ed8",
    borderRadius: 8,
    padding: 13,
    alignItems: "center",
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: "#0f172a",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
    marginTop: 4,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
  },
  txt: { color: "#fff", fontWeight: "700" },
  txtDark: { color: "#0f172a", fontWeight: "700" },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 12,
    gap: 5,
  },
  bold: { fontWeight: "700", color: "#0f172a" },
  sub: { color: "#475569", fontSize: 13 },
  tabs: { flexDirection: "row", backgroundColor: "#1e293b", paddingVertical: 12 },
  tabTxt: { color: "#94a3b8", textAlign: "center", fontWeight: "700", fontSize: 13 },
  tabOn: { color: "#fff" },
});
