/**
 * LG GlobalClone TLL File Parser
 * Parses XML-based TLL files with JSON channel data
 */

export function parseTLLFile(xmlContent) {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, 'text/xml');

  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Failed to parse XML file');
  }

  const modelInfo = {};
  const modelName = xmlDoc.querySelector('ModelName');
  const dtvInfo = xmlDoc.querySelector('DTVInfo');
  const country = xmlDoc.querySelector('country');

  if (modelName) modelInfo.modelName = modelName.textContent;
  if (dtvInfo) modelInfo.dtvInfo = dtvInfo.textContent;
  if (country) modelInfo.country = country.textContent;

  const legacyBroadcast = xmlDoc.querySelector('legacybroadcast');
  let channels = [];

  if (legacyBroadcast?.textContent) {
    try {
      const broadcastData = JSON.parse(legacyBroadcast.textContent);
      if (broadcastData.channelList?.length) {
        let channelIndex = 0;
        channels = broadcastData.channelList
          .map((ch) => {
            const isRadio = ((ch.majorNumber ?? 0) & 0x4000) !== 0 || [2, 10].includes(ch.serviceType);
            return {
              id: broadcastData.channelList.indexOf(ch),
              originalMajorNumber: ch.majorNumber ?? 0,
              channelNumber: (ch.majorNumber ?? 0) & 0x3FFF,
              isRadio: ((ch.majorNumber ?? 0) & 0x4000) !== 0 || [2, 10].includes(ch.serviceType),
              subChannelNumber: ch.minorNumber ?? 0,
              name: ch.channelName || decodeBase64Name(ch.chNameBase64) || 'Unknown',
              source: ch.sourceIndex || 'Unknown',
              networkName: ch.sourceIndex || 'Unknown',
              networkId: ch.networkId ?? 0,
              onid: ch.ONID ?? 0,
              tsid: ch.TSID ?? 0,
              serviceId: ch.SVCID ?? 0,
              programNum: ch.programNum ?? 0,
              physicalNumber: ch.physicalNumber ?? 0,
              visible: !ch.Invisible,
              skipped: ch.skipped ?? false,
              locked: ch.locked ?? false,
              disabled: ch.disabled ?? false,
              fineTuned: ch.fineTuned ?? false,
              scrambled: ch.scrambled ?? false,
              serviceType: ch.serviceType ?? 0,
              frequency: ch.frequency ?? 0,
              satelliteId: ch.satelliteId ?? '',
              pcrPid: ch.pcrPid ?? 0,
              videoPid: ch.videoPid ?? 0,
              audioPid: ch.audioPid ?? 0,
              symbolRate: ch.symbolRate ?? 0,
              soundSystem: ch.soundSystem || '',
              mapType: ch.mapType || '',
              band: ch.band ?? 0,
              plldata: ch.plldata ?? 0,
              deleted: ch.deleted ?? false
            };
          });
      }
    } catch (e) {
      console.error('Failed to parse channel data:', e);
    }
  }

  return { modelInfo, channels };
}

function decodeBase64Name(base64String) {
  if (!base64String) return null;
  try {
    const decoded = atob(base64String);
    return decoded.replace(/\0/g, '').trim();
  } catch {
    return null;
  }
}

export function generateTLLFile(originalXml, channels) {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(originalXml, 'text/xml');
  const legacyBroadcast = xmlDoc.querySelector('legacybroadcast');

  if (legacyBroadcast?.textContent) {
    const broadcastData = JSON.parse(legacyBroadcast.textContent);
    broadcastData.channelList = broadcastData.channelList.map((originalCh, idx) => {
      const updatedCh = channels.find(c => c.id === idx);
      
      if (!updatedCh) {
        // This means it was deleted in our app or was already deleted
        if (!originalCh.deleted && !channels.some(c => c.id === idx)) {
          // It was physically removed from the array, mark it deleted in JSON
          return { ...originalCh, deleted: true, Invisible: true };
        }
        return originalCh;
      }

      // If the channel was marked deleted in our React state but still in the array:
      if (updatedCh.deleted) {
        return { ...originalCh, deleted: true, Invisible: true };
      }

      // Restore it if it was undeleted
      const wasDeleted = originalCh.deleted;

      const newMajorNumber = updatedCh.isRadio ? (updatedCh.channelNumber | 0x4000) : updatedCh.channelNumber;
      const isNumberChanged = newMajorNumber !== (originalCh.majorNumber ?? 0);
      
      return {
        ...originalCh,
        deleted: false,
        majorNumber: newMajorNumber,
        minorNumber: updatedCh.subChannelNumber,
        channelName: updatedCh.name,
        Invisible: !updatedCh.visible,
        skipped: updatedCh.skipped,
        locked: updatedCh.locked,
        disabled: updatedCh.disabled,
        fineTuned: updatedCh.fineTuned,
        ...(isNumberChanged ? { userEditChNumber: true, userSelCHNo: true } : {})
      };
    });
    legacyBroadcast.textContent = JSON.stringify(broadcastData);
  }

  const serializer = new XMLSerializer();
  return serializer.serializeToString(xmlDoc);
}

export const sourceTypeLabels = {
  'ANTENNA ANALOG': 'Analog Antenna',
  'ANTENNA DTV': 'Digital Antenna (DVB-T)',
  'CABLE ANALOG': 'Analog Cable',
  'CABLE DTV': 'Digital Cable (DVB-C)',
  'SATELLITE DTV': 'Satellite (DVB-S)',
  'DATA SERVICE': 'Data Service',
  'IP SERVICE': 'IP Service'
};

export function getSourceLabel(source) {
  return sourceTypeLabels[source] || source;
}
