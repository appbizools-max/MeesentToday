import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, TextInput, Dimensions, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { auth, db } from '../../services/firebase';
import { doc, getDoc, collection, query, where, onSnapshot, limit } from 'firebase/firestore';
import { ALL_CATEGORIES } from '../../data/categories';
import { ALL_PRODUCTS } from '../../data/products';
import ServicesSidebar from '../../components/ServicesSidebar';
const { width } = Dimensions.get('window');
const PRIMARY_COLOR = '#bc36ad';
const SECONDARY_COLOR = '#8a2b7f';
// Pre-defined color pairs for the grid items to maintain the premium look
const COLOR_PALETTES = [
  { color: '#fdf4ff', iconColor: '#bc36ad' },
  { color: '#f0f9ff', iconColor: '#0ea5e9' },
  { color: '#f0fdf4', iconColor: '#10b981' },
  { color: '#fff1f2', iconColor: '#f43f5e' },
  { color: '#f0f9ff', iconColor: '#3b82f6' },
  { color: '#fff1f2', iconColor: '#ec4899' },
  { color: '#fff7ed', iconColor: '#f97316' },
  { color: '#fffbeb', iconColor: '#eab308' },
  { color: '#fdf4ff', iconColor: '#a855f7' },
  { color: '#f0fdf4', iconColor: '#059669' },
];

const SERVICE_CATS = [
  {
    id: 'my-business',
    name: 'My Business',
    icon8: 'https://img.icons8.com/color/96/briefcase.png',
  },
  {
    id: 'doctors',
    name: 'Doctors',
    icon8: 'https://img.icons8.com/color/96/doctor-male.png',
  },
  {
    id: 'repair-services',
    name: 'Repair & Services',
    icon8: 'https://img.icons8.com/color/96/maintenance.png',
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    icon8: 'https://img.icons8.com/color/96/real-estate.png',
  },
  {
    id: 'pg-hostel',
    name: 'PG / Hostel',
    icon8: 'https://img.icons8.com/color/96/bed.png',
  },
  {
    id: 'rent-hire',
    name: 'Rent or Hire',
    icon8: 'https://img.icons8.com/color/96/handshake.png',
  },
  {
    id: 'daily-needs',
    name: 'Daily Needs',
    icon8: 'https://img.icons8.com/color/96/shopping-basket-2.png',
  },
  {
    id: 'beauty-wellness',
    name: 'Beauty',
    icon8: 'https://img.icons8.com/color/96/spa-flower.png',
  },
  {
    id: 'education',
    name: 'Education',
    icon8: 'https://img.icons8.com/color/96/student-male.png',
  },
  {
    id: 'food-dining',
    name: 'Food',
    icon8: 'https://img.icons8.com/color/96/restaurant.png',
  },
  {
    id: 'transport',
    name: 'Transport',
    icon8: 'https://img.icons8.com/color/96/taxi.png',
  },
  {
    id: 'more',
    name: 'More',
    icon8: 'https://img.icons8.com/color/96/more.png',
  },
];

const PRODUCT_CATS = ALL_PRODUCTS.slice(0, 6).map((prod, index) => ({
  id: prod.id,
  name: prod.name,
  image: `https://picsum.photos/seed/${prod.id}/400/400`,
  count: `${(index + 1) * 154} Items`
}));

export default function ServicesHomeScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userVendorStatus, setUserVendorStatus] = useState<string | null>(null);
  const [banners, setBanners] = useState<any[]>([]);
  const [promoBanners, setPromoBanners] = useState<any[]>([]);
  const [topVendors, setTopVendors] = useState<any[]>([]);
  const [registeredVendors, setRegisteredVendors] = useState<any[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(true);

  React.useEffect(() => {
    const fetchStatus = async () => {
      const userId = auth.currentUser?.uid;
      if (userId) {
        const docSnap = await getDoc(doc(db, 'users', userId));
        if (docSnap.exists()) {
          setUserVendorStatus(docSnap.data().vendorStatus || null);
        }
      }
    };
    fetchStatus();

    // Fetch Banners for Services
    const bannerQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'Service'),
      where('isActive', '==', true)
    );

    const unsubscribeBanners = onSnapshot(bannerQuery, (snapshot) => {
      const bannerList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setBanners(bannerList);
    });

    // Fetch Mid-Banners (ServicePromo)
    const promoQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'ServicePromo'),
      where('isActive', '==', true)
    );

    const unsubscribePromo = onSnapshot(promoQuery, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPromoBanners(list);
    });

    // Fetch Top Vendors (Growth Plan)
    const vendorQuery = query(
      collection(db, 'vendors'),
      where('status', '==', 'active'),
      limit(10)
    );

    const unsubscribeVendors = onSnapshot(vendorQuery, (snapshot) => {
      const vendorsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Filter in memory for growth plan
      const growthVendors = vendorsData.filter((v: any) => v.plan === 'growth' || v.isBoosted === true);
      setTopVendors(growthVendors.length > 0 ? growthVendors : vendorsData.slice(0, 5));
      setRegisteredVendors(vendorsData);
      setLoadingVendors(false);
    });

    return () => {
      unsubscribeBanners();
      unsubscribePromo();
      unsubscribeVendors();
    };
  }, []);

  // Auto-scroll logic for banners
  const bannerScrollRef = React.useRef<ScrollView>(null);
  const promoScrollRef = React.useRef<ScrollView>(null);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [activePromoIndex, setActivePromoIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activeBannerIndex + 1) % banners.length;
      bannerScrollRef.current?.scrollTo({ x: nextIndex * (width - 40), animated: true });
      setActiveBannerIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeBannerIndex, banners]);

  useEffect(() => {
    if (promoBanners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activePromoIndex + 1) % promoBanners.length;
      promoScrollRef.current?.scrollTo({ x: nextIndex * (width - 40), animated: true });
      setActivePromoIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activePromoIndex, promoBanners]);
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ServicesSidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        navigation={navigation}
      />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Premium Header Section */}
        <LinearGradient
          colors={[PRIMARY_COLOR, SECONDARY_COLOR]}
          style={styles.headerGradient}
        >
          <SafeAreaView edges={['top']}>
            <View style={styles.headerTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => setSidebarVisible(true)} style={{ marginRight: 15 }}>
                  <Ionicons name="menu" size={30} color="white" />
                </TouchableOpacity>
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.brandTitle}>MEESENT</Text>
                    <View style={{ marginLeft: 8, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                      <Text style={{ fontSize: 10, color: 'white', fontWeight: 'bold', textTransform: 'uppercase' }}>{i18n.language}</Text>
                    </View>
                  </View>
                  <Text style={styles.brandSub}>{t('services_home.brand_sub')}</Text>
                </View>
              </View>
              <View style={styles.headerActions}>
                <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="notifications-outline" size={22} color="white" />
                  <View style={styles.notifBadge} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.profileBtn}>
                  <Ionicons name="person" size={20} color={PRIMARY_COLOR} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.headerContent}>
              <Text style={styles.headerHeadline}>{t('services_home.headline')} {t('services_home.headline_bold')}</Text>
            </View>

            {/* Premium Search Bar */}
            <View style={styles.searchContainer}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={20} color="#94a3b8" />
                <TextInput
                  style={styles.searchInput}
                  placeholder={t('services_home.search_placeholder')}
                  placeholderTextColor="#94a3b8"
                />
                <TouchableOpacity style={styles.filterBtn}>
                  <Ionicons name="options" size={20} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={styles.body}>
          {/* Top Dynamic Carousel (General Services) */}
          {banners.length > 0 && (
            <View style={[styles.bannerContainer, { marginTop: 0, marginBottom: 20 }]}>
              <ScrollView
                ref={bannerScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const index = Math.round(e.nativeEvent.contentOffset.x / (width - 40));
                  setActiveBannerIndex(index);
                }}
                style={styles.bannerCarousel}
              >
                {banners.map((banner: any, index) => (
                  <View key={banner.id || index} style={styles.bannerSlide}>
                    <Image
                      source={{ uri: banner.imageUrl }}
                      style={styles.bannerImage}
                      resizeMode="cover"
                    />
                    {banner.title && (
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.7)']}
                        style={styles.bannerOverlay}
                      >
                        <Text style={styles.bannerSlideTitle}>{banner.title}</Text>
                      </LinearGradient>
                    )}
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Section: Category Grid */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.main_categories')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ServicesList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all_directory')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.catGrid}>
              {SERVICE_CATS.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catCard}
                  onPress={() => {
                    if (cat.id === 'my-business') {
                      if (userVendorStatus === 'active' || userVendorStatus === 'pending_approval' || userVendorStatus === 'pending_payment') {
                        navigation.navigate('VendorDashboard');
                      } else {
                        navigation.navigate('VendorRegistration');
                      }
                    } else {
                      navigation.navigate('ServicesList', { category: cat.name });
                    }
                  }}
                >
                  <View style={styles.catIconContainer}>
                    <Image
                      source={{ uri: cat.icon8 }}
                      style={{ width: 32, height: 32 }}
                      resizeMode="contain"
                    />
                  </View>
                  <Text numberOfLines={1} style={styles.catLabel}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Dynamic Promo Banner Area (Bulk Sourcing) */}
          <View style={styles.bannerContainer}>
            {promoBanners.length > 0 ? (
              <ScrollView
                ref={promoScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const index = Math.round(e.nativeEvent.contentOffset.x / (width - 40));
                  setActivePromoIndex(index);
                }}
                style={styles.bannerCarousel}
              >
                {promoBanners.map((banner: any, index) => (
                  <View key={banner.id || index} style={styles.bannerSlide}>
                    <Image
                      source={{ uri: banner.imageUrl }}
                      style={styles.bannerImage}
                      resizeMode="cover"
                    />
                    {banner.title && (
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.7)']}
                        style={styles.bannerOverlay}
                      >
                        <Text style={styles.bannerSlideTitle}>{banner.title}</Text>
                      </LinearGradient>
                    )}
                  </View>
                ))}
              </ScrollView>
            ) : (
              <TouchableOpacity style={styles.promoBanner}>
                <LinearGradient
                  colors={['#1e293b', '#0f172a']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.promoGradient}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.promoTitle}>{t('services_home.bulk_sourcing_title')}</Text>
                    <Text style={styles.promoDesc}>{t('services_home.bulk_sourcing_desc')}</Text>
                    <View style={styles.promoBtn}>
                      <Text style={styles.promoBtnText}>{t('services_home.start_sourcing')}</Text>
                    </View>
                  </View>
                  <Ionicons name="rocket" size={80} color="rgba(255,255,255,0.1)" style={styles.promoIcon} />
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>

          {/* Section: Product Mart Categories (NEW) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.product_mart')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProductsList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all_mart')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.catGrid}>
              {PRODUCT_CATS.map((prod) => (
                <TouchableOpacity
                  key={prod.id}
                  style={styles.catCard}
                  onPress={() => navigation.navigate('ProductsList', { category: prod.name })}
                >
                  <View style={[styles.catIconContainer, { backgroundColor: '#f0f9ff' }]}>
                    <Image
                      source={{ uri: prod.image }}
                      style={{ width: 32, height: 32, borderRadius: 10 }}
                      resizeMode="cover"
                    />
                  </View>
                  <Text numberOfLines={1} style={styles.catLabel}>{t(`product_categories.${prod.id}`)}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.catCard}
                onPress={() => navigation.navigate('ProductsList', { category: 'All' })}
              >
                <View style={styles.catIconContainer}>
                  <Ionicons name="grid-outline" size={24} color="#64748b" />
                </View>
                <Text numberOfLines={1} style={styles.catLabel}>{t('services_home.all_mart')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Section: Featured Products (Moved Below) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.featured_products')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProductsList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all')}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
              {PRODUCT_CATS.map((prod) => (
                <TouchableOpacity
                  key={prod.id}
                  style={styles.productCard}
                  onPress={() => navigation.navigate('ProductsList', { category: prod.name })}
                >
                  <View style={styles.productImgContainer}>
                    <Image source={{ uri: prod.image }} style={styles.productImg} />
                    <View style={styles.hotBadge}>
                      <Text style={styles.hotBadgeText}>{t('services_home.hot')}</Text>
                    </View>
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>{t(`product_categories.${prod.id}`)}</Text>
                    <View style={styles.productFooter}>
                      <Text style={styles.productCount}>{prod.count.replace('Items', t('services_home.items'))}</Text>
                      <View style={styles.productArrow}>
                        <Ionicons name="arrow-forward" size={14} color="white" />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
              <View style={{ width: 20 }} />
            </ScrollView>
          </View>

          {/* Section: Top Rated Vendors (Moved Below Featured Products) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.top_rated_vendors')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ServicesList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all')}</Text>
              </TouchableOpacity>
            </View>

            {loadingVendors ? (
              <ActivityIndicator color={PRIMARY_COLOR} />
            ) : topVendors.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('services_home.finding_partners')}</Text>
              </View>
            ) : (
              <View style={{ paddingHorizontal: 20 }}>
                {topVendors.slice(0, 5).map((vendor) => (
                  <TouchableOpacity
                    key={vendor.id}
                    style={styles.realtimeVendorCard}
                    onPress={() => navigation.navigate('ServiceDetail', { service: vendor })}
                  >
                    <View style={styles.realtimeVendorImgWrapper}>
                      <Image
                        source={{ uri: vendor.businessImage || `https://picsum.photos/seed/${vendor.id}/400/300` }}
                        style={styles.realtimeVendorImg}
                      />
                      {vendor.isOnline !== false && (
                        <View style={styles.onlinePulseOuter}>
                          <View style={styles.onlinePulseInner} />
                        </View>
                      )}
                    </View>
                    <View style={styles.realtimeVendorInfo}>
                      <View style={styles.realtimeHeader}>
                        <Text style={styles.realtimeVendorName} numberOfLines={1}>{vendor.businessName}</Text>
                        <View style={styles.liveBadge}>
                          <View style={styles.liveDot} />
                          <Text style={styles.liveText}>LIVE</Text>
                        </View>
                      </View>
                      <Text style={styles.realtimeVendorLoc} numberOfLines={1}>
                        <Ionicons name="location" size={12} color="#64748b" /> {vendor.location || 'Local Area'}
                      </Text>
                      <View style={styles.realtimeFooter}>
                        <View style={styles.ratingBoxMini}>
                          <Ionicons name="star" size={10} color="white" />
                          <Text style={styles.ratingVal}>4.8</Text>
                        </View>
                        <Text style={styles.vendorPriceMini}>₹ {vendor.priceForTwo || '499'} • {vendor.category || 'Service'}</Text>
                      </View>
                    </View>
                    <TouchableOpacity style={styles.callBtnMini}>
                      <Ionicons name="call" size={18} color="white" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Section: Registered Shops (NEW) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('services_home.registered_shops')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ServicesList', { category: 'All' })}>
                <Text style={styles.viewAll}>{t('services_home.view_all_mart')}</Text>
              </TouchableOpacity>
            </View>

            {loadingVendors ? (
              <ActivityIndicator color={PRIMARY_COLOR} />
            ) : registeredVendors.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('services_home.growing_shops')}</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
                {registeredVendors.map((vendor) => (
                  <TouchableOpacity
                    key={vendor.id}
                    style={styles.vendorCard}
                    onPress={() => navigation.navigate('ServiceDetail', { service: vendor })}
                  >
                    <View style={styles.vendorImgContainer}>
                      <Image
                        source={{ uri: vendor.businessImage || `https://picsum.photos/seed/${vendor.id}/400/300` }}
                        style={styles.vendorImg}
                      />
                      {vendor.isVerified && (
                        <View style={styles.verifiedBadge}>
                          <Ionicons name="shield-checkmark" size={10} color="white" />
                        </View>
                      )}
                    </View>
                    <View style={styles.vendorInfo}>
                      <Text style={styles.vendorName} numberOfLines={1}>{vendor.businessName}</Text>
                      <Text style={styles.vendorLocMini} numberOfLines={1}>{vendor.location?.split(',')[0] || 'Local Shop'}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
                <View style={{ width: 20 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdfdfd' },
  headerGradient: {
    paddingBottom: 30,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: 'white',
    letterSpacing: -1.5,
  },
  brandSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: 'bold',
    marginTop: -4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    backgroundColor: '#ff4d4d',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: PRIMARY_COLOR,
  },
  profileBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'white',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 10,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  greetingText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  userName: {
    fontSize: 16,
    color: 'white',
    fontWeight: '900',
    marginLeft: 5,
  },
  headerHeadline: {
    fontSize: 28,
    color: 'white',
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 34,
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginTop: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    height: 60,
    borderRadius: 18,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  filterBtn: {
    width: 40,
    height: 40,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    paddingTop: 10,
  },
  section: {
    marginTop: 10,
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  viewAll: {
    fontSize: 13,
    color: PRIMARY_COLOR,
    fontWeight: 'bold',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  catCard: {
    width: (width - 64) / 4,
    alignItems: 'center',
    marginBottom: 20,
  },
  catIconContainer: {
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1e293b',
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  bannerContainer: { marginHorizontal: 20, marginBottom: 30, borderRadius: 30, overflow: 'hidden' },
  bannerCarousel: { height: 130 },
  bannerSlide: { width: width - 40, height: 130, position: 'relative' },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 50, justifyContent: 'flex-end', padding: 15 },
  bannerSlideTitle: { color: 'white', fontSize: 14, fontWeight: '900' },
  promoBanner: {
    borderRadius: 30,
    overflow: 'hidden',
    marginBottom: 30,
  },
  promoGradient: {
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '900',
  },
  promoDesc: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 15,
  },
  promoBtn: {
    backgroundColor: '#bc36ad',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  promoBtnText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  promoIcon: {
    position: 'absolute',
    right: -10,
    bottom: -10,
  },
  productCard: {
    width: 200,
    backgroundColor: 'white',
    marginRight: 15,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  productImgContainer: {
    width: '100%',
    height: 120,
    position: 'relative',
  },
  productImg: {
    width: '100%',
    height: '100%',
  },
  hotBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  hotBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  productInfo: {
    padding: 15,
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 10,
    height: 40,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productCount: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  productArrow: {
    width: 24,
    height: 24,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vendorCard: {
    width: 160,
    backgroundColor: 'white',
    marginRight: 15,
    borderRadius: 20,
    padding: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  vendorImgContainer: {
    width: '100%',
    height: 100,
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 10,
    position: 'relative',
  },
  vendorImg: {
    width: '100%',
    height: '100%',
  },
  verifiedBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: '#3b82f6',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  recommendBadgeMini: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: '#bc36ad',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  vendorInfo: {
    marginTop: 5,
  },
  vendorName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  ratingRowMini: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingTextMini: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#475569',
    marginLeft: 3,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#cbd5e1',
    marginHorizontal: 5,
  },
  vendorLocMini: {
    fontSize: 11,
    color: '#94a3b8',
    flex: 1,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  realtimeVendorCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 12,
    marginBottom: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 5,
    elevation: 1,
  },
  realtimeVendorImgWrapper: {
    position: 'relative',
    padding: 3,
  },
  realtimeVendorImg: {
    width: 80,
    height: 80,
    borderRadius: 15,
    backgroundColor: '#f1f5f9',
    borderWidth: 2,
    borderColor: '#22c55e', // Glowing ring
  },
  onlinePulseOuter: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    padding: 4,
    borderRadius: 10,
  },
  onlinePulseInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
    borderWidth: 2,
    borderColor: 'white',
  },
  realtimeVendorInfo: {
    flex: 1,
    marginLeft: 15,
  },
  realtimeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  realtimeVendorName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    flex: 1,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff1f2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ef4444',
  },
  realtimeVendorLoc: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 8,
  },
  realtimeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ratingBoxMini: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16a34a',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    gap: 4,
  },
  ratingVal: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  vendorPriceMini: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  callBtnMini: {
    width: 40,
    height: 40,
    backgroundColor: '#bc36ad',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
});