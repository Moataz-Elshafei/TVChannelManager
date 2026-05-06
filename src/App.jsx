import React, { useState, useCallback } from 'react'
import { parseTLLFile, generateTLLFile, getSourceLabel } from './utils/tllParser'
import './App.css'

function App() {
  const [channels, setChannels] = useState([])
  const [modelInfo, setModelInfo] = useState(null)
  const [originalContent, setOriginalContent] = useState('')
  const [selectedChannels, setSelectedChannels] = useState(new Set())
  const [filter, setFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'tv', 'radio'
  const [sourceFilter, setSourceFilter] = useState('all') // 'all', 'SATELLITE DIGITAL', etc
  const [showDeleted, setShowDeleted] = useState(false)
  const [sortBy, setSortBy] = useState('channelNumber')
  const [groupBy, setGroupBy] = useState('none')

  const [categories, setCategories] = useState(['إسلامي', 'تعليمي', 'أفلام', 'مسلسلات', 'أطفال', 'رياضة', 'أخبار', 'أفلام أجنبية', 'وثائقي','عام',])
  const [showCategoryManager, setShowCategoryManager] = useState(false)
  const [newCategory, setNewCategory] = useState('')

  const handleFileLoad = useCallback((event) => {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target.result
      setOriginalContent(content)
      try {
        const { modelInfo: info, channels: chs } = parseTLLFile(content)
        setModelInfo(info)
        setChannels(chs)
        setSelectedChannels(new Set())
        setSourceFilter('all')
      } catch (err) {
        alert('Error parsing file: ' + err.message)
      }
    }
    reader.readAsText(file)
  }, [])

  const handleSave = useCallback(() => {
    if (!originalContent) return
    const newContent = generateTLLFile(originalContent, channels)
    const blob = new Blob([newContent], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'GlobalClone00001.TLL'
    a.click()
    URL.revokeObjectURL(url)
  }, [originalContent, channels])

  const handleSaveProject = useCallback(() => {
    if (!originalContent) return
    const projectData = {
      version: 'tv-channel-manager-v1',
      timestamp: new Date().toISOString(),
      categories,
      channels,
      originalContent
    }
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `TVChannelManager_Project_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [originalContent, channels, categories])

  const handleLoadProject = useCallback((event) => {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const projectData = JSON.parse(e.target.result)
        if (projectData.version !== 'tv-channel-manager-v1') {
          alert('Invalid project file format')
          return
        }
        if (projectData.categories) setCategories(projectData.categories)
        if (projectData.channels) setChannels(projectData.channels)
        if (projectData.originalContent) setOriginalContent(projectData.originalContent)
        if (projectData.modelInfo) setModelInfo(projectData.modelInfo)
        setSelectedChannels(new Set())
        setSourceFilter('all')
        alert('Project loaded successfully')
      } catch (err) {
        alert('Error loading project: ' + err.message)
      }
    }
    reader.readAsText(file)
  }, [])

  const updateChannel = useCallback((id, updates) => {
    setChannels(prev => prev.map(ch =>
      ch.id === id ? { ...ch, ...updates } : ch
    ))
  }, [])

  const toggleSelect = useCallback((id) => {
    setSelectedChannels(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }, [])

  const addCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory.trim())) {
      setCategories([...categories, newCategory.trim()]);
      setNewCategory('');
    }
  };

  const removeCategory = (cat) => {
    setCategories(prev => prev.filter(c => c !== cat));
    setChannels(prev => prev.map(ch => ch.category === cat ? { ...ch, category: '' } : ch));
  };

  const moveCategory = (index, dir) => {
    setCategories(prev => {
      const arr = [...prev];
      if (dir === 'up' && index > 0) {
        [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
      } else if (dir === 'down' && index < arr.length - 1) {
        [arr[index + 1], arr[index]] = [arr[index], arr[index + 1]];
      }
      return arr;
    });
  };

  const autoNumberByCategory = () => {
    if (sourceFilter === 'all') {
      alert("Please select a specific Network (e.g., SATELLITE DIGITAL) from the filter first. Numbering must be done per network!");
      return;
    }
    
    setChannels(prev => {
      const newChannels = [...prev];
      const sourceChannels = newChannels.filter(ch => ch.source === sourceFilter && !ch.deleted);
      const otherChannels = newChannels.filter(ch => ch.source !== sourceFilter || ch.deleted);
      
      sourceChannels.sort((a, b) => {
        const catA = a.category || '';
        const catB = b.category || '';
        if (catA === catB) return a.channelNumber - b.channelNumber;
        const indexA = categories.indexOf(catA);
        const indexB = categories.indexOf(catB);
        const orderA = indexA === -1 ? 9999 : indexA;
        const orderB = indexB === -1 ? 9999 : indexB;
        return orderA - orderB;
      });
      
      sourceChannels.forEach((ch, idx) => { ch.channelNumber = idx + 1; });
      return [...sourceChannels, ...otherChannels];
    });
    setSortBy('channelNumber');
  };

  const filteredChannels = channels
    .filter(ch => {
      if (!showDeleted && ch.deleted) return false;
      // Type filter: check isRadio flag or serviceType (2=radio, 10=advanced radio, 25=UHD)
      const isRadioChannel = ch.isRadio || [2, 10].includes(ch.serviceType);
      if (typeFilter === 'tv' && isRadioChannel) return false;
      if (typeFilter === 'radio' && !isRadioChannel) return false;
      if (sourceFilter !== 'all' && ch.source !== sourceFilter) return false;
      
      return ch.name.toLowerCase().includes(filter.toLowerCase()) ||
             ch.channelNumber.toString().includes(filter) ||
             ch.source.toLowerCase().includes(filter.toLowerCase());
    })
    .sort((a, b) => {
      if (sortBy === 'channelNumber') return a.channelNumber - b.channelNumber
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'source') return a.source.localeCompare(b.source)
      return 0
    })

  const uniqueSources = [...new Set(channels.map(ch => ch.source))].filter(Boolean)

  const reorderChannel = useCallback((id, newNumber, currentFilteredChannels) => {
    const visibleChannels = currentFilteredChannels || filteredChannels
    const targetNum = Math.max(1, Math.min(newNumber, visibleChannels.length))
    setChannels(prev => {
      const currentIndex = prev.findIndex(ch => ch.id === id)
      if (currentIndex === -1) return prev
      // Find insertion point in full array based on filtered position
      const targetChannel = visibleChannels[targetNum - 1]
      let insertIndex = targetChannel ? prev.findIndex(ch => ch.id === targetChannel.id) : prev.length
      if (insertIndex === -1) insertIndex = prev.length
      const newChannels = [...prev]
      const [moved] = newChannels.splice(currentIndex, 1)
      // Adjust insertIndex if we removed before it
      const adjustedInsertIndex = currentIndex < insertIndex ? insertIndex - 1 : insertIndex
      newChannels.splice(adjustedInsertIndex, 0, moved)
      // Split into visible (passes current filters) and hidden
      const isChannelVisible = (ch) => {
        if (!showDeleted && ch.deleted) return false
        const isRadioChannel = ch.isRadio || [2, 10].includes(ch.serviceType)
        if (typeFilter === 'tv' && isRadioChannel) return false
        if (typeFilter === 'radio' && !isRadioChannel) return false
        if (sourceFilter !== 'all' && ch.source !== sourceFilter) return false
        return true
      }
      const visible = newChannels.filter(isChannelVisible)
      const hidden = newChannels.filter(ch => !isChannelVisible(ch))
      // Renumber visible 1..N, then hidden N+1..end
      return [
        ...visible.map((ch, idx) => {
          const newChannelNum = idx + 1
          const radioFlag = (ch.originalMajorNumber ?? 0) & 0x4000
          return { ...ch, channelNumber: newChannelNum, originalMajorNumber: newChannelNum | radioFlag }
        }),
        ...hidden.map((ch, idx) => {
          const newChannelNum = visible.length + idx + 1
          const radioFlag = (ch.originalMajorNumber ?? 0) & 0x4000
          return { ...ch, channelNumber: newChannelNum, originalMajorNumber: newChannelNum | radioFlag }
        })
      ]
    })
  }, [filteredChannels, showDeleted, typeFilter, sourceFilter])

  const moveChannel = useCallback((id, direction, currentFilteredChannels) => {
    const visibleChannels = currentFilteredChannels || filteredChannels
    const visibleIndex = visibleChannels.findIndex(ch => ch.id === id)
    if (visibleIndex === -1) return
    const newVisibleIndex = direction === 'up' ? visibleIndex - 1 : visibleIndex + 1
    if (newVisibleIndex < 0 || newVisibleIndex >= visibleChannels.length) return
    const targetChannel = visibleChannels[newVisibleIndex]
    setChannels(prev => {
      const currentIndex = prev.findIndex(ch => ch.id === id)
      const targetIndex = prev.findIndex(ch => ch.id === targetChannel.id)
      if (currentIndex === -1 || targetIndex === -1) return prev
      const newChannels = [...prev]
      const [moved] = newChannels.splice(currentIndex, 1)
      const adjustedTargetIndex = currentIndex < targetIndex ? targetIndex - 1 : targetIndex
      newChannels.splice(adjustedTargetIndex, 0, moved)
      // Split into visible and hidden, renumber visible 1..N
      const isChannelVisible = (ch) => {
        if (!showDeleted && ch.deleted) return false
        const isRadioChannel = ch.isRadio || [2, 10].includes(ch.serviceType)
        if (typeFilter === 'tv' && isRadioChannel) return false
        if (typeFilter === 'radio' && !isRadioChannel) return false
        if (sourceFilter !== 'all' && ch.source !== sourceFilter) return false
        return true
      }
      const visible = newChannels.filter(isChannelVisible)
      const hidden = newChannels.filter(ch => !isChannelVisible(ch))
      return [
        ...visible.map((ch, idx) => {
          const newChannelNum = idx + 1
          const radioFlag = (ch.originalMajorNumber ?? 0) & 0x4000
          return { ...ch, channelNumber: newChannelNum, originalMajorNumber: newChannelNum | radioFlag }
        }),
        ...hidden.map((ch, idx) => {
          const newChannelNum = visible.length + idx + 1
          const radioFlag = (ch.originalMajorNumber ?? 0) & 0x4000
          return { ...ch, channelNumber: newChannelNum, originalMajorNumber: newChannelNum | radioFlag }
        })
      ]
    })
  }, [filteredChannels, showDeleted, typeFilter, sourceFilter])

  const selectAll = useCallback(() => {
    setSelectedChannels(new Set(filteredChannels.map(ch => ch.id)))
  }, [filteredChannels])

  const deselectAll = useCallback(() => {
    setSelectedChannels(new Set())
  }, [])

  const deleteSelected = useCallback(() => {
    setChannels(prev => prev.map(ch => 
      selectedChannels.has(ch.id) ? { ...ch, deleted: true } : ch
    ))
    setSelectedChannels(new Set())
  }, [selectedChannels])

  return (
    <div className="app">
      <header className="header">
        <h1>TV Channel Manager</h1>
        <div className="file-controls">
          <label className="file-input">
            <input
              type="file"
              accept=".TLL,.tll,.xml"
              onChange={handleFileLoad}
              style={{ display: 'none' }}
            />
            <span className="btn btn-primary">Load TLL</span>
          </label>
          <label className="file-input">
            <input
              type="file"
              accept=".json"
              onChange={handleLoadProject}
              style={{ display: 'none' }}
            />
            <span className="btn btn-secondary">Load Project</span>
          </label>
          {channels.length > 0 && (
            <>
              <button className="btn btn-secondary" onClick={() => setShowCategoryManager(true)}>
                Categories
              </button>
              <button className="btn btn-secondary" onClick={handleSaveProject}>
                Save Project
              </button>
              <button className="btn btn-primary" onClick={handleSave}>
                Export TLL
              </button>
            </>
          )}
        </div>
      </header>

      {modelInfo && (
        <div className="model-info">
          <h3>TV Model Information</h3>
          <div className="info-grid">
            <div><strong>Model:</strong> {modelInfo.modelName}</div>
            <div><strong>DTV Type:</strong> {modelInfo.dtvInfo}</div>
            <div><strong>Country:</strong> {modelInfo.country}</div>
            {modelInfo.version && (
              <div><strong>Version:</strong> {modelInfo.version}</div>
            )}
          </div>
        </div>
      )}

      {channels.length > 0 && (
        <>
          <div className="toolbar">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search channels..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <div className="sort-box">
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="all">All Types</option>
                <option value="tv">TV Only</option>
                <option value="radio">Radio Only</option>
              </select>
            </div>
            <div className="sort-box">
              <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                <option value="all">All Networks</option>
                {uniqueSources.map(src => (
                  <option key={src} value={src}>{getSourceLabel(src)}</option>
                ))}
              </select>
            </div>
            <div className="sort-box">
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
                Show Deleted
              </label>
            </div>
            <div className="sort-box">
              <label>Sort by:</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="channelNumber">Number</option>
                <option value="name">Name</option>
                <option value="source">Network</option>
              </select>
            </div>
            <div className="sort-box">
              <label>Group by:</label>
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                <option value="none">None</option>
                <option value="source">Network Source</option>
                <option value="type">Type (TV/Radio)</option>
              </select>
            </div>
            <div className="selection-controls">
              <button className="btn btn-primary" style={{background: '#8b5cf6', borderColor: '#8b5cf6', marginRight: '10px'}} onClick={autoNumberByCategory} title="Auto renumber channels based on category priority">
                Auto-Sort by Category
              </button>
              <button className="btn btn-small btn-secondary" onClick={selectAll}>
                Select All
              </button>
              <button className="btn btn-small btn-secondary" onClick={deselectAll}>
                Deselect All
              </button>
              {selectedChannels.size > 0 && (
                <button className="btn btn-danger" onClick={deleteSelected}>
                  Delete Selected ({selectedChannels.size})
                </button>
              )}
            </div>
          </div>

          {(() => {
            const totalTV = channels.filter(ch => !ch.isRadio && ![2, 10].includes(ch.serviceType)).length;
            const totalRadio = channels.filter(ch => ch.isRadio || [2, 10].includes(ch.serviceType)).length;
            const filteredTV = filteredChannels.filter(ch => !ch.isRadio && ![2, 10].includes(ch.serviceType)).length;
            const filteredRadio = filteredChannels.filter(ch => ch.isRadio || [2, 10].includes(ch.serviceType)).length;
            const sourceBreakdown = [...new Set(channels.map(ch => ch.source))].filter(Boolean).map(src => {
              const total = channels.filter(ch => ch.source === src).length;
              const filtered = filteredChannels.filter(ch => ch.source === src).length;
              return { source: src, total, filtered };
            });
            return (
              <div className="stats">
                <span>Total: {channels.length} (TV: {totalTV}, Radio: {totalRadio})</span>
                <span> | Filtered: {filteredChannels.length} (TV: {filteredTV}, Radio: {filteredRadio})</span>
                <span> | Selected: {selectedChannels.size}</span>
                {sourceBreakdown.map(({ source, total, filtered }) => (
                  <span key={source}> | {getSourceLabel(source)}: {filtered}/{total}</span>
                ))}
              </div>
            );
          })()}

          <div className="channel-list">
            <div className="channel-header">
              <div className="col-checkbox"></div>
              <div className="col-num">#</div>
              <div className="col-name">Channel Name</div>
              <div className="col-type">Type</div>
              <div className="col-source">Network</div>
              <div className="col-category">Category</div>
              <div className="col-toggles">Status</div>
              <div className="col-actions">Actions</div>
            </div>
            {(() => {
              let currentGroup = null;
              return filteredChannels.map((channel, index) => {
                let groupHeader = null;
                const channelGroup = groupBy === 'source' ? getSourceLabel(channel.source) : 
                                   groupBy === 'type' ? (channel.isRadio ? 'Radio' : 'TV') : null;
                
                if (groupBy !== 'none' && currentGroup !== channelGroup) {
                  currentGroup = channelGroup;
                  groupHeader = <div key={`group-${channelGroup}`} className="group-header">{channelGroup}</div>;
                }

                return (
                  <React.Fragment key={channel.id}>
                    {groupHeader}
                    <div
                      className={`channel-row ${!channel.visible ? 'hidden' : ''} ${channel.deleted ? 'deleted' : ''} ${selectedChannels.has(channel.id) ? 'selected' : ''}`}
                    >
                      <div className="col-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedChannels.has(channel.id)}
                          onChange={() => toggleSelect(channel.id)}
                        />
                      </div>
                      <div className="col-num">
                        <input
                          type="number"
                          value={channel.channelNumber}
                          onChange={(e) => reorderChannel(channel.id, parseInt(e.target.value) || 0, filteredChannels)}
                          onBlur={(e) => reorderChannel(channel.id, parseInt(e.target.value) || channel.channelNumber, filteredChannels)}
                          className="num-input"
                          disabled={channel.deleted}
                        />
                      </div>
                      <div className="col-name">
                        <input
                          type="text"
                          value={channel.name}
                          onChange={(e) => updateChannel(channel.id, { name: e.target.value })}
                          disabled={channel.deleted}
                        />
                      </div>
                      <div className="col-type">
                        <span className={`type-badge ${channel.isRadio ? 'radio' : 'tv'}`}>
                          {channel.isRadio ? 'Radio' : 'TV'}
                        </span>
                      </div>
                      <div className="col-source">
                        {getSourceLabel(channel.source)}
                      </div>
                      <div className="col-category">
                        <select 
                          value={channel.category || ''} 
                          onChange={(e) => updateChannel(channel.id, { category: e.target.value })}
                          disabled={channel.deleted}
                        >
                          <option value="">Uncategorized</option>
                          {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="col-toggles">
                        <label className="toggle-label" title="Locked">
                          <input type="checkbox" checked={channel.locked} onChange={(e) => updateChannel(channel.id, { locked: e.target.checked })} />
                          <span className="toggle-text">🔒</span>
                        </label>
                        <label className="toggle-label" title="Skip">
                          <input type="checkbox" checked={channel.skipped} onChange={(e) => updateChannel(channel.id, { skipped: e.target.checked })} />
                          <span className="toggle-text">⏭️</span>
                        </label>
                        <label className="toggle-label" title="Hidden">
                          <input type="checkbox" checked={!channel.visible} onChange={(e) => updateChannel(channel.id, { visible: !e.target.checked })} />
                          <span className="toggle-text">👁️‍🗨️</span>
                        </label>
                      </div>
                      <div className="col-actions">
                        {channel.deleted ? (
                          <button className="btn-icon" style={{color: '#10b981', background: 'rgba(16, 185, 129, 0.2)', width: '100%', fontSize: '12px'}} onClick={() => updateChannel(channel.id, { deleted: false })}>
                            Restore
                          </button>
                        ) : (
                          <>
                            <button
                              className="btn-icon"
                              onClick={() => moveChannel(channel.id, 'up', filteredChannels)}
                              disabled={index === 0}
                              title="Move Up"
                            >
                              ↑
                            </button>
                            <button
                              className="btn-icon"
                              onClick={() => moveChannel(channel.id, 'down', filteredChannels)}
                              disabled={index === filteredChannels.length - 1}
                              title="Move Down"
                            >
                              ↓
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              });
            })()}
          </div>
        </>
      )}

      {channels.length === 0 && (
        <div className="empty-state">
          <h2>No channels loaded</h2>
          <p>Click "Load TLL" to import from TV, or "Load Project" to resume editing.</p>
        </div>
      )}

      {showCategoryManager && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Manage Categories</h2>
            <div className="add-category">
              <input 
                type="text" 
                placeholder="New category name..." 
                value={newCategory} 
                onChange={(e) => setNewCategory(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && addCategory()}
              />
              <button className="btn btn-primary" onClick={addCategory}>Add</button>
            </div>
            
            <div className="cat-list">
              {categories.map((cat, index) => (
                <div key={cat} className="category-item">
                  <span>{cat}</span>
                  <div className="cat-actions">
                    <button className="btn-icon" onClick={() => moveCategory(index, 'up')} disabled={index === 0}>↑</button>
                    <button className="btn-icon" onClick={() => moveCategory(index, 'down')} disabled={index === categories.length - 1}>↓</button>
                    <button className="btn-icon" style={{color: '#ef4444'}} onClick={() => removeCategory(cat)}>✕</button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="modal-close">
              <button className="btn btn-secondary" onClick={() => setShowCategoryManager(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
