// src/components/SearchBox.tsx
import { memo } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

interface Props {
  query: string;
  onChangeQuery: (text: string) => void;
  statusText: string;
}

function SearchBoxBase({ query, onChangeQuery, statusText }: Props) {
  return (
    <View>
      <TextInput
        style={styles.input}
        placeholder="Cari makanan atau donor…"
        placeholderTextColor="#888"
        value={query}
        onChangeText={onChangeQuery}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel="Cari makanan atau donor"
      />
      <Text style={styles.status} accessibilityLiveRegion="polite">
        {statusText}
      </Text>
    </View>
  );
}

export const SearchBox = memo(SearchBoxBase);

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: "#555",
    borderRadius: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    color: "#fff",
    backgroundColor: "#1a1a1a",
  },
  status: { color: "#888", fontSize: 12, marginTop: 6, marginBottom: 10 },
});
