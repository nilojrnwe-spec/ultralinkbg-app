import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Share,
  Alert,
  StyleSheet,
} from "react-native";
import { WebView } from "react-native-webview";

const PIX_PADRAO = "000201..."; // cole aqui o código Pix copia-e-cola
const URL_PORTAL = "https://ultralinkbxg.mikweb.com.br/";
const URL_VELOCIDADE = "https://fast.com/";
const WHATSAPP_SUPORTE = "https://wa.me/5527995754254";

export default function App() {
  const [aba, setAba] = useState("pix");
  const [codigoPix, setCodigoPix] = useState(PIX_PADRAO);

  const copiarPix = async () => {
    try {
      await Share.share({ message: codigoPix, title: "Pix UltraLinkBG" });
    } catch {
      Alert.alert("Erro", "Não foi possível abrir o compartilhamento.");
    }
  };

  return (
    <SafeAreaView style={styles.tela}>
      <View style={styles.topo}>
        <Text style={styles.marca}>UltraLinkBG</Text>
      </View>

      {aba === "pix" && (
        <View style={styles.conteudo}>
          <Text style={styles.titulo}>Pix copia e cola</Text>
          <Text style={styles.dica}>
            Segure no código para copiar ou toque em Enviar para o WhatsApp/banco:
          </Text>
          <TextInput
            style={styles.caixaPix}
            value={codigoPix}
            onChangeText={setCodigoPix}
            multiline
          />
          <TouchableOpacity style={styles.botaoVerde} onPress={copiarPix}>
            <Text style={styles.textoBotao}>Copiar / Enviar Pix</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoAzul} onPress={() => setAba("boleto")}>
            <Text style={styles.textoBotao}>Abrir Boleto / 2ª Via</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoCinza} onPress={() => setAba("suporte")}>
            <Text style={styles.textoBotao}>Suporte WhatsApp</Text>
          </TouchableOpacity>
        </View>
      )}

      {aba === "boleto" && <WebView source={{ uri: URL_PORTAL }} style={styles.web} />}

      {aba === "velocidade" && (
        <WebView source={{ uri: URL_VELOCIDADE }} style={styles.web} />
      )}

      {aba === "suporte" && (
        <WebView source={{ uri: WHATSAPP_SUPORTE }} style={styles.web} />
      )}

      <View style={styles.abas}>
        <TouchableOpacity style={styles.abaBtn} onPress={() => setAba("pix")}>
          <Text style={styles.abaTxt}>Pix</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.abaBtn} onPress={() => setAba("boleto")}>
          <Text style={styles.abaTxt}>Boleto</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.abaBtn} onPress={() => setAba("velocidade")}>
          <Text style={styles.abaTxt}>Velocidade</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.abaBtn} onPress={() => setAba("suporte")}>
          <Text style={styles.abaTxt}>Suporte</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#0f172a" },
  topo: { padding: 14, backgroundColor: "#1e293b" },
  marca: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  conteudo: { flex: 1, padding: 18, gap: 12, backgroundColor: "#f8fafc" },
  titulo: { fontSize: 20, fontWeight: "bold", color: "#0f172a" },
  dica: { fontSize: 13, color: "#475569" },
  caixaPix: {
    borderWidth: 1,
    borderColor: "#94a3b8",
    borderRadius: 8,
    padding: 12,
    minHeight: 110,
    backgroundColor: "#fff",
    color: "#0f172a",
  },
  botaoVerde: { backgroundColor: "#15803d", padding: 14, borderRadius: 8, alignItems: "center" },
  botaoAzul: { backgroundColor: "#1d4ed8", padding: 14, borderRadius: 8, alignItems: "center" },
  botaoCinza: { backgroundColor: "#334155", padding: 14, borderRadius: 8, alignItems: "center" },
  textoBotao: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  web: { flex: 1 },
  abas: { flexDirection: "row", backgroundColor: "#1e293b", paddingVertical: 10 },
  abaBtn: { flex: 1, alignItems: "center" },
  abaTxt: { color: "#fff", fontWeight: "bold", fontSize: 13 },
});
