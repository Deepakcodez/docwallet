import React from 'react'
import { Tap } from './tap'
import { router } from 'expo-router'
import { View } from 'react-native'
import { Icon } from './icon'
import { C } from '@/theme'

type Props = {}

export default function BackButton({ }: Props) {
    return (
        <Tap
            onPress={() => router.back()} style={{ height: 50, width: 50, borderRadius: 100 }}>
            <View style={{
                padding: 8,
                experimental_backgroundImage: "linear-gradient(0deg, #3D3D3D  0%,  #2B2B2B 100%)",
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderTopWidth: 1,
                borderColor: C.border,
                overflow: 'hidden', width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 100
            }}>
                <Icon name="back" size={20} color={C.text} />
            </View>
        </Tap>)
}