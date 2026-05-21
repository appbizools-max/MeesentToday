import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '@services/firebase';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

export default function ProfileSetupScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSaveProfile = async () => {
    if (!name || !email) {
      Toast.show({
        type: 'error',
        text1: t('profile_setup.required_fields'),
        text2: t('profile_setup.enter_name_email'),
      });
      return;
    }

    setLoading(true);
    const userId = auth.currentUser?.uid;
    try {
      let profileImageUrl = '';

      if (image && userId) {
        const response = await fetch(image);
        const blob = await response.blob();
        const storageRef = ref(storage, `profiles/${userId}`);
        await uploadBytes(storageRef, blob);
        profileImageUrl = await getDownloadURL(storageRef);
      }

      if (userId) {
        await updateDoc(doc(db, 'users', userId), {
          name,
          email,
          location,
          profileImage: profileImageUrl,
          profileCompleted: true,
          updatedAt: new Date(),
        });

        Toast.show({
          type: 'success',
          text1: t('profile_setup.profile_updated'),
          text2: t('profile_setup.account_ready'),
        });

        // Navigation to main app is handled by RootNavigator observing auth state
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('profile_setup.update_failed'),
        text2: error.message || t('profile_setup.something_wrong'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView className="flex-1 px-6 pt-12">
          <Text className="text-3xl font-bold text-gray-900 mb-2">{t('profile_setup.complete_profile')}</Text>
          <Text className="text-gray-600 mb-8">{t('profile_setup.tell_us_about_you')}</Text>

          {/* Profile Image Picker */}
          <TouchableOpacity onPress={pickImage} className="items-center mb-8">
            <View className="w-32 h-32 bg-gray-100 rounded-full items-center justify-center border-2 border-primary overflow-hidden">
              {image ? (
                <Image source={{ uri: image }} className="w-full h-full" />
              ) : (
                <View className="items-center">
                  <Text className="text-primary text-xs font-bold">{t('profile_setup.add_photo')}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Form Fields */}
          <View className="space-y-4">
            <View>
              <Text className="text-gray-700 font-medium mb-2">{t('profile_setup.full_name')}</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-4 text-base"
                placeholder={t('profile_setup.john_doe')}
                value={name}
                onChangeText={setName}
              />
            </View>

            <View>
              <Text className="text-gray-700 font-medium mb-2">{t('profile_setup.email_address')}</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-4 text-base"
                placeholder={t('profile_setup.john_email')}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View>
              <Text className="text-gray-700 font-medium mb-2">{t('profile_setup.location_city')}</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-4 text-base"
                placeholder={t('profile_setup.mumbai_india')}
                value={location}
                onChangeText={setLocation}
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSaveProfile}
            disabled={loading}
            className={`py-4 rounded-lg mt-10 mb-10 ${loading ? 'bg-gray-300' : 'bg-primary'}`}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-semibold text-base">
                {t('profile_setup.start_exploring')}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
