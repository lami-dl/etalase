import { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import KartuProduk from '@/components/KartuProduk';
import { LayarError, LayarMemuat } from '@/components/LayarStatus';
import TombolFilter from '@/components/TombolFilter';
import { WARNA } from '@/constants/warna';
import { ambilDaftarProduk } from '@/lib/api';
import { muatFavorit, simpanFavorit } from '@/lib/favorit';

export default function Beranda() {
  const router = useRouter();
  const [daftarProduk, setDaftarProduk] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [pesanError, setPesanError] = useState('');
  const [favorit, setFavorit] = useState([]);
  const [kataKunci, setKataKunci] = useState('');
  const [hanyaFavorit, setHanyaFavorit] = useState(false);
  const [menyegarkan, setMenyegarkan] = useState(false);
  const [kategoriAktif, setKategoriAktif] = useState('semua');
  const [urutTermurah, setUrutTermurah] = useState(false);

  async function muatProduk() {
    setMemuat(true);
    setPesanError('');
    try {
      const data = await ambilDaftarProduk();
      setDaftarProduk(data);
    } catch (error) {
      setPesanError(error.message);
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    muatProduk();
    muatFavoritTersimpan();
  }, []);

  async function muatFavoritTersimpan() {
    const tersimpan = await muatFavorit();
    setFavorit(tersimpan);
  }

  // Menarik daftar ke bawah: ambil data lagi tanpa layar memuat penuh.
  async function segarkan() {
    setMenyegarkan(true);
    try {
      const data = await ambilDaftarProduk();
      setDaftarProduk(data);
    } catch (error) {
      setPesanError(error.message);
    } finally {
      setMenyegarkan(false);
    }
  }

  function ubahFavorit(id) {
    let favoritBaru;
    if (favorit.includes(id)) {
      favoritBaru = favorit.filter((idFavorit) => idFavorit !== id);
    } else {
      favoritBaru = [...favorit, id];
    }
    setFavorit(favoritBaru);
    simpanFavorit(favoritBaru);
  }

  if (memuat) {
    return <LayarMemuat />;
  }

  if (pesanError) {
    return <LayarError pesan={pesanError} onCobaLagi={muatProduk} />;
  }

  // Daftar kategori unik dari data, ditambah pilihan "semua".
  const daftarKategori = [
    'semua',
    ...new Set(daftarProduk.map((produk) => produk.category)),
  ];

  const produkTampil = daftarProduk.filter((produk) => {
    const cocokKataKunci = produk.title
      .toLowerCase()
      .includes(kataKunci.toLowerCase());
    const cocokKategori =
      kategoriAktif === 'semua' || produk.category === kategoriAktif;
    const cocokFavorit = !hanyaFavorit || favorit.includes(produk.id);
    return cocokKataKunci && cocokKategori && cocokFavorit;
  });

  // Tombol "Termurah": urutkan dari harga terendah tanpa mengubah array asli.
  const produkUrut = urutTermurah
    ? [...produkTampil].sort((a, b) => a.price - b.price)
    : produkTampil;

  return (
    <View style={styles.layar}>
      <View style={styles.kepala}>
        <Text style={styles.sapaan}>Halo, selamat datang 👋</Text>
        <Text style={styles.judul}>Temukan produk favoritmu</Text>

        <View style={styles.kotakCari}>
          <Ionicons name="search" size={20} color={WARNA.teksRedup} />
          <TextInput
            style={styles.inputCari}
            placeholder="Cari produk..."
            placeholderTextColor={WARNA.teksRedup}
            value={kataKunci}
            onChangeText={setKataKunci}
          />
          {kataKunci !== '' && (
            <Pressable onPress={() => setKataKunci('')} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={20}
                color={WARNA.teksRedup}
              />
            </Pressable>
          )}
        </View>

        <View style={styles.barisFilter}>
          <TombolFilter
            label="Semua"
            ikon="grid-outline"
            aktif={!hanyaFavorit}
            onTekan={() => setHanyaFavorit(false)}
          />
          <TombolFilter
            label={`Favorit (${favorit.length})`}
            ikon="heart"
            aktif={hanyaFavorit}
            onTekan={() => setHanyaFavorit(true)}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.gulirKategori}
          contentContainerStyle={styles.daftarKategori}
        >
          {daftarKategori.map((kategori) => {
            const aktif = kategori === kategoriAktif;
            return (
              <Pressable
                key={kategori}
                style={[
                  styles.tombolKategori,
                  aktif && styles.tombolKategoriAktif,
                ]}
                onPress={() => setKategoriAktif(kategori)}
              >
                <Text
                  style={[
                    styles.teksKategori,
                    aktif && styles.teksKategoriAktif,
                  ]}
                >
                  {kategori}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.barisJumlah}>
          <Text style={styles.jumlah}>
            {produkTampil.length} produk ditemukan
          </Text>
          <Pressable
            style={[styles.tombolUrut, urutTermurah && styles.tombolUrutAktif]}
            onPress={() => setUrutTermurah(!urutTermurah)}
          >
            <Ionicons
              name="swap-vertical"
              size={14}
              color={urutTermurah ? WARNA.kartu : WARNA.utama}
            />
            <Text
              style={[styles.teksUrut, urutTermurah && styles.teksUrutAktif]}
            >
              Termurah
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={produkUrut}
        keyExtractor={(produk) => produk.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.barisKolom}
        contentContainerStyle={styles.isiDaftar}
        refreshing={menyegarkan}
        onRefresh={segarkan}
        renderItem={({ item }) => (
          <KartuProduk
            produk={item}
            favorit={favorit.includes(item.id)}
            onTekan={() => router.push(`/produk/${item.id}`)}
            onTekanFavorit={() => ubahFavorit(item.id)}
          />
        )}
        ListEmptyComponent={
          hanyaFavorit && favorit.length === 0 ? (
            <View style={styles.kosong}>
              <Ionicons name="heart-outline" size={56} color={WARNA.garis} />
              <Text style={styles.judulKosong}>Belum ada favorit</Text>
              <Text style={styles.teksKosong}>
                Tekan ikon hati pada produk untuk menyimpannya di sini.
              </Text>
            </View>
          ) : (
            <View style={styles.kosong}>
              <Ionicons name="search-outline" size={56} color={WARNA.garis} />
              <Text style={styles.judulKosong}>Produk tidak ditemukan</Text>
              <Text style={styles.teksKosong}>
                Coba kata kunci lain, misalnya "watch" atau "apple".
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layar: {
    flex: 1,
  },
  kepala: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sapaan: {
    fontSize: 14,
    color: WARNA.teksRedup,
  },
  judul: {
    fontSize: 22,
    fontWeight: 'bold',
    color: WARNA.teks,
    marginTop: 4,
    marginBottom: 16,
  },
  kotakCari: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: WARNA.kartu,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: WARNA.garis,
    paddingHorizontal: 12,
  },
  inputCari: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: WARNA.teks,
  },
  gulirKategori: {
    marginTop: 12,
  },
  barisFilter: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  daftarKategori: {
    gap: 8,
  },
  tombolKategori: {
    backgroundColor: WARNA.utamaMuda,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tombolKategoriAktif: {
    backgroundColor: WARNA.utama,
  },
  teksKategori: {
    fontSize: 12,
    fontWeight: '600',
    color: WARNA.utama,
    textTransform: 'capitalize',
  },
  teksKategoriAktif: {
    color: WARNA.kartu,
  },
  barisJumlah: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 12,
  },
  jumlah: {
    fontSize: 13,
    color: WARNA.teksRedup,
  },
  tombolUrut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: WARNA.utamaMuda,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tombolUrutAktif: {
    backgroundColor: WARNA.utama,
  },
  teksUrut: {
    fontSize: 12,
    fontWeight: '600',
    color: WARNA.utama,
  },
  teksUrutAktif: {
    color: WARNA.kartu,
  },
  isiDaftar: {
    paddingHorizontal: 16,
  },
  barisKolom: {
    justifyContent: 'space-between',
  },
  kosong: {
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 32,
  },
  judulKosong: {
    fontSize: 16,
    fontWeight: 'bold',
    color: WARNA.teks,
    marginTop: 12,
  },
  teksKosong: {
    fontSize: 14,
    color: WARNA.teksRedup,
    textAlign: 'center',
    marginTop: 4,
  },
});
