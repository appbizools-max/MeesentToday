import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

export default function SelectionScreen({ navigation }: any) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 bg-white">
      <StatusBar style="light" />

      {/* Purple Header Section */}
      <View className="bg-primary pt-16 pb-12 rounded-b-[40px] items-center px-6">
        <Text className="text-white text-5xl font-black tracking-tighter mb-4">MEESENT</Text>
        <Text className="text-white text-2xl font-bold mb-2">{t('selection.header_title')}</Text>
        <Text className="text-white/80 text-center font-medium mb-6">{t('selection.header_subtitle')}</Text>
        
        <TouchableOpacity 
          onPress={() => navigation.navigate('Language')}
          className="flex-row items-center bg-white/20 px-4 py-2 rounded-full"
        >
          <Ionicons name="language" size={16} color="white" />
          <Text className="text-white ml-2 font-bold">{t('sidebar.change_language')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 -mt-8 px-6" showsVerticalScrollIndicator={false}>
        {/* Jobs Card (Decreased Size) */}
        <TouchableOpacity
          onPress={() => navigation.navigate('JobsWorld')}
          className="bg-white rounded-[20px] p-3 shadow-lg shadow-black/5 mb-3 border border-gray-100"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <View className="bg-primary/5 self-start px-2 py-0.5 rounded-full mb-1">
                <Text className="text-primary text-[8px] font-bold uppercase tracking-widest">{t('selection.jobs_badge')}</Text>
              </View>
              <Text className="text-gray-900 text-lg font-bold mb-1">{t('selection.jobs_title')}</Text>
              <Text className="text-gray-400 text-xs leading-tight font-medium" numberOfLines={2}>
                {t('selection.jobs_subtitle')}
              </Text>
            </View>
            <View className="w-14 h-14 items-center justify-center">
              <Image
                source={require('../../assets/images/jobs_card.png')}
                className="w-full h-full"
                resizeMode="contain"
              />
            </View>
          </View>
        </TouchableOpacity>

        {/* Services Card (Balanced Size) */}
        <TouchableOpacity
          onPress={() => navigation.navigate('ServicesWorld')}
          className="bg-primary rounded-[32px] p-6 shadow-xl shadow-primary/20 mb-6 overflow-hidden"
        >
          {/* Background Decorative Circles */}
          <View className="absolute -top-8 -right-8 w-32 h-32 bg-white/10 rounded-full" />
          <View className="absolute -bottom-8 -left-8 w-24 h-24 bg-white/5 rounded-full" />

          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <View className="bg-white/20 self-start px-3 py-1 rounded-full mb-3">
                <Text className="text-white text-[9px] font-black uppercase tracking-widest">{t('selection.services_badge')}</Text>
              </View>
              <Text className="text-white text-2xl font-black mb-2 leading-tight">{t('selection.services_title')}</Text>
              <Text className="text-white/80 text-xs font-bold mb-4" numberOfLines={2}>
                {t('selection.services_subtitle')}
              </Text>
              
              <View className="bg-white self-start px-4 py-2 rounded-xl">
                <Text className="text-primary font-black text-[10px] uppercase tracking-wider">{t('selection.services_view')}</Text>
              </View>
            </View>
            <View className="w-24 h-24 items-center justify-center bg-white/10 rounded-2xl p-3">
              <Image
                source={require('../../assets/images/services_card.png')}
                className="w-full h-full"
                resizeMode="contain"
              />
            </View>
          </View>
        </TouchableOpacity>

        {/* Footer Text */}
        <View className="items-center pb-12">
          <View className="w-12 h-1 bg-gray-100 rounded-full mb-6" />
          <Text className="text-gray-400 font-bold tracking-[4px] text-xs mb-1">{t('selection.footer_booking')}</Text>
          <Text className="text-gray-300 font-bold text-[10px]">{t('selection.footer_brand')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}
