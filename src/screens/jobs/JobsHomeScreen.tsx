import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../services/firebase';
import { collection, query, orderBy, onSnapshot, where, limit } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';

import JobsSidebar from '../../components/JobsSidebar';

const { width } = Dimensions.get('window');

const JobsHomeScreen = ({ navigation }: any) => {
  const { t, i18n } = useTranslation();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [promoBanners, setPromoBanners] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const categories = [
    { id: 1, title: t('jobs.private_jobs'), icon: 'globe', color: '#EA580C' },
    { id: 2, title: t('jobs.central_govt'), icon: 'flag', color: '#2563EB' },
    { id: 3, title: t('jobs.state_govt'), icon: 'business', color: '#bc36ad' },
  ];

  const fetchJobs = useCallback(() => {
    setLoading(true);
    // Fetch recent jobs with real-time updates
    const q = query(
      collection(db, 'jobs'),
      limit(30)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allJobs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort in memory to avoid index requirements
      const processedJobs = allJobs
        .filter((j: any) => j.status === 'Active')
        .sort((a: any, b: any) => {
          // Priority 1: Top Visibility
          if (a.isTopVisibility && !b.isTopVisibility) return -1;
          if (!a.isTopVisibility && b.isTopVisibility) return 1;

          // Priority 2: Date
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
          return dateB - dateA;
        })
        .slice(0, 10);

      setJobs(processedJobs);
      setLoading(false);
      setRefreshing(false);
    }, (error) => {
      console.error("Error fetching jobs:", error);
      setLoading(false);
      setRefreshing(false);
    });

    // Fetch banners
    const bannerQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'Job'),
      where('isActive', '==', true)
    );

    const unsubscribeBanners = onSnapshot(bannerQuery, (snapshot) => {
      const bannerList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setBanners(bannerList);
    });

    // Fetch Mid-Banners (JobPromo)
    const promoQuery = query(
      collection(db, 'banners'),
      where('type', '==', 'JobPromo'),
      where('isActive', '==', true)
    );

    const unsubscribePromo = onSnapshot(promoQuery, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPromoBanners(list);
    });

    return () => {
      unsubscribe();
      unsubscribeBanners();
      unsubscribePromo();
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

  useEffect(() => {
    const unsubscribe = fetchJobs();
    return () => unsubscribe();
  }, [fetchJobs]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchJobs();
  }, [fetchJobs]);

  const getStatusBadge = (status: string) => {
    if (status === 'Expired') return { label: t('jobs_list.closed'), color: '#EF4444' };
    if (status === 'Soon') return { label: t('jobs_list.ending_soon'), color: '#F59E0B' };
    return { label: t('jobs_list.active'), color: '#10B981' };
  };
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.menuButton} onPress={() => setSidebarVisible(true)} activeOpacity={0.7}>
            <Ionicons name="menu" size={28} color="#1e293b" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.welcomeText}>{t('home.hello')}, {t('home.explorer')} <Text style={{ fontSize: 14 }}>👋</Text></Text>
              <View style={{ marginLeft: 8, backgroundColor: '#f3e8ff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                <Text style={{ fontSize: 10, color: '#bc36ad', fontWeight: 'bold', textTransform: 'uppercase' }}>{i18n.language}</Text>
              </View>
            </View>
            <Text style={styles.headerTitle}>{t('home.find_your')} <Text style={styles.highlightText}>{t('home.dream_job')}</Text></Text>
          </View>
        </View>
        <TouchableOpacity style={styles.actionButton} onPress={() => { }} activeOpacity={0.7}>
          <Ionicons name="heart-outline" size={24} color="#1E293B" />
          <View style={styles.actionDot} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#bc36ad']}
            tintColor="#bc36ad"
          />
        }
      >
        {/* Hero Banner Carousel - Dynamic */}
        <View style={styles.bannerContainer}>
          {banners.length > 0 ? (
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
                  {/* Optional Overlay if title exists */}
                  {banner.title && (
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.6)']}
                      style={styles.bannerOverlay}
                    >
                      <Text style={styles.bannerSlideTitle}>{banner.title}</Text>
                    </LinearGradient>
                  )}
                </View>
              ))}
            </ScrollView>
          ) : (
            <LinearGradient
              colors={['#bc36ad', '#9d2d91', '#8b2a80']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroBanner}
            >
              <View style={styles.bannerCircle} />
              <View style={styles.bannerContent}>
                <View style={styles.bannerBadge}>
                  <MaterialCommunityIcons name="creation" size={10} color="#fff" />
                  <Text style={styles.bannerBadgeText}>{t('jobs.new_jobs_count')}</Text>
                </View>
                <Text style={styles.bannerTitle}>{t('jobs.banner_title')}</Text>
                <Text style={styles.bannerSub}>{t('jobs.banner_sub')}</Text>
              </View>
              <View style={styles.bannerRightSide}>
                <View style={styles.bannerIconGlass}>
                  <MaterialCommunityIcons name="briefcase-check" size={32} color="#fff" />
                </View>
              </View>
            </LinearGradient>
          )}
        </View>

        {/* Categories Section - Reduced Size */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('jobs.categories')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryCard}
                onPress={() => navigation.navigate('Jobs', { category: category.title })}
              >
                <View style={styles.categoryIconCircle}>
                  <Ionicons name={category.icon as any} size={18} color={category.color} />
                </View>
                <Text style={styles.categoryTitle}>{category.title}</Text>
                <View style={styles.categoryFooter}>
                  <Text style={styles.jobCountText}>{t('jobs.view_jobs')}</Text>
                  <View style={styles.categoryArrow}>
                    <Ionicons name="arrow-forward" size={10} color="#bc36ad" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Post a Job Section - FRIENDLY & EASY UI */}
        <View style={styles.postJobWrapper}>
          <View style={styles.postJobSimpleCard}>
            <View style={styles.postJobSimpleTop}>
              <View style={styles.postJobSimpleIcon}>
                <MaterialCommunityIcons name="account-group" size={24} color="#bc36ad" />
              </View>
              <View style={styles.postJobSimpleText}>
                <Text style={styles.postJobSimpleTitle}>{t('jobs.post_job_free')}</Text>
                <Text style={styles.postJobSimpleSub}>{t('jobs.post_job_sub')}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.postJobSimpleBtn}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('PostJob')}
            >
              <Text style={styles.postJobSimpleBtnText}>{t('jobs.post_job_btn')}</Text>
              <Ionicons name="add-circle" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dynamic Promo Banner Area (Jobs Promo) */}
        {promoBanners.length > 0 && (
          <View style={[styles.bannerContainer, { marginTop: 10, marginBottom: 10 }]}>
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
          </View>
        )}

        {/* Recent Notifications List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home.recent_notifications')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Jobs', { category: 'All Jobs' })}>
              <Text style={styles.viewAllText}>{t('home.view_all')}</Text>
            </TouchableOpacity>
          </View>

          {loading && !refreshing ? (
            <ActivityIndicator size="large" color="#bc36ad" style={{ marginTop: 20 }} />
          ) : jobs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="briefcase-outline" size={50} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>{t('home.no_jobs')}</Text>
            </View>
          ) : (
            jobs.slice(0, 10).map((job) => {
              const badge = getStatusBadge(job.status);
              return (
                <TouchableOpacity
                  key={job.id}
                  activeOpacity={0.7}
                  style={[styles.premiumCard, job.status === 'Expired' && { opacity: 0.7 }]}
                  onPress={() => navigation.navigate('JobDetail', { jobId: job.id })}
                >
                  <View style={styles.cardMain}>
                    <View style={styles.cardLogoContainer}>
                      <View style={styles.cardLogoInner}>
                        {job.imageUrl ? (
                          <Image source={{ uri: job.imageUrl }} style={styles.fullImage} resizeMode="cover" />
                        ) : (
                          <MaterialCommunityIcons name="bank" size={24} color="#bc36ad" />
                        )}
                      </View>
                      {job.isVerified && (
                        <View style={styles.cardVerifiedBadge}>
                          <MaterialCommunityIcons name="check-decagram" size={10} color="#fff" />
                        </View>
                      )}
                    </View>

                    <View style={styles.cardInfo}>
                      <View style={styles.cardTitleRow}>
                        <Text style={styles.cardTitle} numberOfLines={1}>{job.title}</Text>
                        <View style={[styles.cardTypeChip, { backgroundColor: '#f3e8ff' }]}>
                          <Text style={styles.cardTypeChipText}>{job.type?.split(' ')[0] || 'FT'}</Text>
                        </View>
                      </View>

                      <View style={styles.cardCompanyRow}>
                        <Text style={styles.cardCompany} numberOfLines={1}>{job.company}</Text>
                        {badge && (
                          <View style={[styles.cardStatusBadge, { backgroundColor: badge.color + '15' }]}>
                            <Text style={[styles.cardStatusText, { color: badge.color }]}>{badge.label}</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.cardMetaRow}>
                        <View style={styles.cardMetaItem}>
                          <Ionicons name="location-outline" size={12} color="#94a3b8" />
                          <Text style={styles.cardMetaText}>{job.location?.split(',')[0]}</Text>
                        </View>
                        <View style={styles.cardMetaDivider} />
                        <View style={styles.cardMetaItem}>
                          <Ionicons name="briefcase-outline" size={12} color="#94a3b8" />
                          <Text style={styles.cardMetaText}>{job.experience || 'Fresher'}</Text>
                        </View>
                        <View style={styles.cardMetaDivider} />
                        <View style={styles.cardMetaItem}>
                          <Ionicons name="time-outline" size={12} color="#94a3b8" />
                          <Text style={styles.cardMetaText}>{job.lastDate ? 'Soon' : 'Active'}</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.cardSalaryContainer}>
                      <Text style={styles.cardSalaryLabel}>{t('jobs_list.est_salary')}</Text>
                      <Text style={styles.cardSalaryValue}>{job.salary || t('jobs_list.negotiable')}</Text>
                    </View>
                    <View style={styles.cardActionBtn}>
                      <Text style={styles.cardActionText}>{t('jobs_list.view_details')}</Text>
                      <Ionicons name="chevron-forward" size={12} color="#bc36ad" />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Job Seekers Premium Promo */}
        <View style={styles.postJobWrapper}>
          <View style={styles.premiumSeekerCard}>
            <View style={styles.premiumSeekerTop}>
              <View style={styles.premiumSeekerIcon}>
                <MaterialCommunityIcons name="star-shooting" size={24} color="#bc36ad" />
              </View>
              <View style={styles.premiumSeekerTextContainer}>
                <Text style={styles.premiumSeekerTitle}>{t('home.premium_job_seekers')}</Text>
                <Text style={styles.premiumSeekerSub}>{t('home.starting_at')}</Text>
              </View>
            </View>

            <View style={styles.premiumSeekerBenefits}>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="flash" size={14} color="#f59e0b" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.urgent_recruitment')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="cash-outline" size={14} color="#10b981" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.high_salary')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="rocket-outline" size={14} color="#bc36ad" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.fast_response')}</Text>
              </View>
              <View style={styles.premiumSeekerBenefitItem}>
                <Ionicons name="document-text-outline" size={14} color="#3b82f6" />
                <Text style={styles.premiumSeekerBenefitText}>{t('home.show_more')}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.premiumSeekerBtn}
              onPress={() => navigation.navigate('UpgradeSeeker')}
            >
              <Text style={styles.premiumSeekerBtnText}>{t('home.upgrade_now')}</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>

      <JobsSidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        navigation={navigation}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuButton: {
    padding: 4,
    marginRight: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    marginLeft: 16,
    flex: 1,
  },
  welcomeText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1e293b',
    marginTop: 2,
    letterSpacing: -0.5,
  },
  highlightText: {
    color: '#bc36ad',
  },
  actionButton: {
    width: 48,
    height: 48,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
  },
  actionDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    backgroundColor: '#ef4444',
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#F8FAFC',
  },
  section: { marginTop: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', paddingHorizontal: 24, marginBottom: 16 },
  viewAllText: { fontSize: 13, color: '#bc36ad', fontWeight: '700' },
  horizontalScroll: { paddingLeft: 24 },

  // Banner Styles
  bannerContainer: { marginHorizontal: 20, marginTop: 10, borderRadius: 24, overflow: 'hidden' },
  bannerCarousel: { height: 130 },
  bannerSlide: { width: width - 40, height: 130, position: 'relative' },
  bannerImage: { width: '100%', height: '100%' },
  bannerOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 50, justifyContent: 'flex-end', padding: 12 },
  bannerSlideTitle: { color: 'white', fontSize: 14, fontWeight: '900', letterSpacing: -0.5 },
  heroBanner: {
    padding: 20,
    borderRadius: 24,
    height: 130,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  bannerCircle: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.1)', width: 100, height: 100, borderRadius: 50, top: -20, right: -20 },
  bannerContent: { flex: 1, justifyContent: 'center' },
  bannerBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', marginBottom: 8 },
  bannerBadgeText: { color: '#fff', fontSize: 8, fontWeight: '900' },
  bannerTitle: { fontSize: 20, fontWeight: '900', color: '#fff', lineHeight: 24 },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 4, fontWeight: '500' },
  bannerPrimaryBtn: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, marginTop: 12, alignSelf: 'flex-start' },
  bannerPrimaryBtnText: { color: '#bc36ad', fontSize: 11, fontWeight: '900', marginRight: 4 },
  bannerRightSide: { justifyContent: 'center', alignItems: 'flex-end', width: 50 },
  bannerIconGlass: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', transform: [{ rotate: '15deg' }] },

  // Category Styles
  categoryCard: {
    width: 110,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  categoryTitle: { fontSize: 12, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  categoryFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobCountText: { fontSize: 9, color: '#94A3B8', fontWeight: '700' },
  categoryArrow: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FDF2F8', justifyContent: 'center', alignItems: 'center' },

  // Post Job Styles - FRIENDLY & EASY (COMPACT)
  postJobWrapper: { paddingHorizontal: 20, marginTop: 25, marginBottom: 10 },
  postJobSimpleCard: {
    backgroundColor: '#fdf4ff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fae8ff',
  },
  postJobSimpleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  postJobSimpleIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
  postJobSimpleText: {
    marginLeft: 14,
    flex: 1,
  },
  postJobSimpleTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  postJobSimpleSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    fontWeight: '500',
    lineHeight: 15,
  },
  postJobSimpleBtn: {
    backgroundColor: '#bc36ad',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  postJobSimpleBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    marginRight: 6,
  },

  // Premium Seeker Card Styles
  premiumSeekerCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#fdf4ff',
    shadowColor: '#bc36ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  premiumSeekerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  premiumSeekerIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#fdf4ff',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumSeekerTextContainer: {
    marginLeft: 14,
    flex: 1,
  },
  premiumSeekerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  premiumSeekerSub: {
    fontSize: 12,
    color: '#bc36ad',
    marginTop: 2,
    fontWeight: '800',
  },
  premiumSeekerBenefits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  premiumSeekerBenefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  premiumSeekerBenefitText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginLeft: 6,
  },
  premiumSeekerBtn: {
    backgroundColor: '#bc36ad',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
  },
  premiumSeekerBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    marginRight: 8,
  },

  // Job List Styles
  premiumCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  cardMain: { flexDirection: 'row' },
  cardLogoContainer: { position: 'relative', marginRight: 14 },
  cardLogoInner: {
    width: 52,
    height: 52,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
  },
  fullImage: { width: '100%', height: '100%' },
  cardVerifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#bc36ad',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  cardInfo: { flex: 1 },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#1e293b', flex: 1, marginRight: 8 },
  cardTypeChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cardTypeChipText: { fontSize: 9, fontWeight: '800', color: '#bc36ad', textTransform: 'uppercase' },
  cardCompanyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  cardCompany: { fontSize: 13, fontWeight: '600', color: '#64748b', marginRight: 8 },
  cardStatusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  cardStatusText: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  cardMetaItem: { flexDirection: 'row', alignItems: 'center' },
  cardMetaText: { fontSize: 11, color: '#94a3b8', marginLeft: 4, fontWeight: '600' },
  cardMetaDivider: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#cbd5e1', marginHorizontal: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f8fafc',
  },
  cardSalaryContainer: { flexDirection: 'column' },
  cardSalaryLabel: { fontSize: 9, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardSalaryValue: { fontSize: 13, fontWeight: '800', color: '#1e293b', marginTop: 1 },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf4ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  cardActionText: { fontSize: 11, fontWeight: '800', color: '#bc36ad', marginRight: 4 },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 40 },
  emptyStateText: { marginTop: 10, fontSize: 14, color: '#94A3B8', fontWeight: '600' },
});

export default JobsHomeScreen;
