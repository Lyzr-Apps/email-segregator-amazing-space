import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import {
  Upload,
  FileText,
  Download,
  RefreshCw,
  Loader2,
  BarChart,
  TrendingUp,
  Mail,
  Building,
  Users,
  Calendar,
  AlertCircle,
  CheckCircle
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'

// Agent ID from workflow.json
const AGENT_ID = '697c730d5e4abfa0b0e15beb'

// TypeScript interfaces from REAL test response data (actual_test_response)
interface SummaryData {
  total_emails: number
  total_business: number
  total_free: number
  business_percentage: number
  free_percentage: number
}

interface WeekData {
  week: string
  business_count: number
  free_count: number
  total: number
}

interface PlaybookData {
  playbook_name: string
  business_count: number
  free_count: number
  total: number
}

interface WeekPlaybookData {
  week: string
  playbook: string
  business_count: number
  free_count: number
  total: number
}

interface TopDomain {
  domain: string
  count: number
}

interface AgentResult {
  summary: SummaryData
  by_week: WeekData[]
  by_playbook: PlaybookData[]
  by_week_and_playbook: WeekPlaybookData[]
  top_business_domains: TopDomain[]
  processing_notes?: string
}

interface AgentResponseData extends NormalizedAgentResponse {
  result: AgentResult
}

// File drag-drop component
function FileUploadZone({
  onFileSelect,
  disabled
}: {
  onFileSelect: (file: File) => void
  disabled: boolean
}) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) setIsDragging(true)
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (disabled) return

    const file = e.dataTransfer.files[0]
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      onFileSelect(file)
    }
  }, [onFileSelect, disabled])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onFileSelect(file)
    }
  }, [onFileSelect])

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        isDragging
          ? 'border-blue-500 bg-blue-50'
          : disabled
          ? 'border-gray-200 bg-gray-50 cursor-not-allowed'
          : 'border-gray-300 hover:border-gray-400'
      }`}
    >
      <Upload className={`mx-auto h-12 w-12 mb-4 ${disabled ? 'text-gray-300' : 'text-gray-400'}`} />
      <p className="text-base font-medium mb-2 text-gray-700">
        Drop your CSV/Excel file here
      </p>
      <p className="text-sm text-gray-500 mb-4">
        or click to browse
      </p>
      <Input
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleFileInput}
        disabled={disabled}
        className="hidden"
        id="file-input"
      />
      <label htmlFor="file-input">
        <Button variant="outline" disabled={disabled} asChild>
          <span className="cursor-pointer">
            <FileText className="h-4 w-4 mr-2" />
            Browse Files
          </span>
        </Button>
      </label>
    </div>
  )
}

// Summary stats card
function SummaryCard({
  title,
  value,
  percentage,
  icon: Icon,
  variant
}: {
  title: string
  value: number
  percentage?: number
  icon: any
  variant: 'default' | 'success' | 'warning'
}) {
  const bgColor = variant === 'success' ? 'bg-green-50' : variant === 'warning' ? 'bg-orange-50' : 'bg-blue-50'
  const textColor = variant === 'success' ? 'text-green-700' : variant === 'warning' ? 'text-orange-700' : 'text-blue-700'
  const iconColor = variant === 'success' ? 'text-green-600' : variant === 'warning' ? 'text-orange-600' : 'text-blue-600'

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="flex items-baseline gap-2">
          <p className="text-3xl font-bold text-gray-900">{value.toLocaleString()}</p>
          {percentage !== undefined && (
            <Badge variant="outline" className={`${bgColor} ${textColor} border-0`}>
              {percentage.toFixed(1)}%
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Column mapping component
function ColumnMapping({
  csvColumns,
  mappings,
  onMappingChange,
  onAnalyze,
  isAnalyzing
}: {
  csvColumns: string[]
  mappings: { email: string; playbook: string; date: string }
  onMappingChange: (field: 'email' | 'playbook' | 'date', value: string) => void
  onAnalyze: () => void
  isAnalyzing: boolean
}) {
  const canAnalyze = mappings.email && mappings.playbook && mappings.date

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Map Your Columns</CardTitle>
        <CardDescription>Select which columns contain email, playbook, and date information</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="space-y-2">
            <Label htmlFor="email-column">Email Column</Label>
            <Select value={mappings.email} onValueChange={(v) => onMappingChange('email', v)}>
              <SelectTrigger id="email-column">
                <SelectValue placeholder="Select email column" />
              </SelectTrigger>
              <SelectContent>
                {csvColumns.map((col) => (
                  <SelectItem key={col} value={col}>{col}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="playbook-column">Playbook Column</Label>
            <Select value={mappings.playbook} onValueChange={(v) => onMappingChange('playbook', v)}>
              <SelectTrigger id="playbook-column">
                <SelectValue placeholder="Select playbook column" />
              </SelectTrigger>
              <SelectContent>
                {csvColumns.map((col) => (
                  <SelectItem key={col} value={col}>{col}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date-column">Date Column</Label>
            <Select value={mappings.date} onValueChange={(v) => onMappingChange('date', v)}>
              <SelectTrigger id="date-column">
                <SelectValue placeholder="Select date column" />
              </SelectTrigger>
              <SelectContent>
                {csvColumns.map((col) => (
                  <SelectItem key={col} value={col}>{col}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          onClick={onAnalyze}
          disabled={!canAnalyze || isAnalyzing}
          className="w-full bg-blue-600 hover:bg-blue-700"
          size="lg"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Analyzing Emails...
            </>
          ) : (
            <>
              <BarChart className="h-5 w-5 mr-2" />
              Analyze Emails
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}

// Main dashboard component
export default function Home() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [csvColumns, setCsvColumns] = useState<string[]>([])
  const [csvData, setCsvData] = useState<string>('')
  const [columnMappings, setColumnMappings] = useState({ email: '', playbook: '', date: '' })
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [response, setResponse] = useState<AgentResponseData | null>(null)
  const [selectedWeek, setSelectedWeek] = useState<string>('all')
  const [googleSheetUrl, setGoogleSheetUrl] = useState<string>('')
  const [showGoogleSheetInput, setShowGoogleSheetInput] = useState(false)
  const [isLoadingSheet, setIsLoadingSheet] = useState(false)

  // Parse CSV file
  const handleFileSelect = useCallback(async (file: File) => {
    setUploadedFile(file)
    setError(null)
    setResponse(null)
    setCsvColumns([])
    setColumnMappings({ email: '', playbook: '', date: '' })

    try {
      const text = await file.text()
      setCsvData(text)

      // Extract column headers (first line)
      const lines = text.split('\n').filter(line => line.trim())
      if (lines.length === 0) {
        setError('CSV file is empty')
        return
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''))
      setCsvColumns(headers)

      // Auto-detect common column names
      const emailCol = headers.find(h => /email|e-mail|mail/i.test(h)) || ''
      const playbookCol = headers.find(h => /playbook|campaign|play/i.test(h)) || ''
      const dateCol = headers.find(h => /date|time|created|sent/i.test(h)) || ''

      setColumnMappings({
        email: emailCol,
        playbook: playbookCol,
        date: dateCol
      })
    } catch (err) {
      setError('Failed to read CSV file')
      console.error(err)
    }
  }, [])

  // Handle column mapping change
  const handleMappingChange = useCallback((field: 'email' | 'playbook' | 'date', value: string) => {
    setColumnMappings(prev => ({ ...prev, [field]: value }))
  }, [])

  // Handle Google Sheets connection
  const handleConnectGoogleSheet = useCallback(async () => {
    if (!googleSheetUrl.trim()) {
      setError('Please enter a Google Sheet URL')
      return
    }

    setIsLoadingSheet(true)
    setError(null)
    setUploadedFile(null)
    setCsvColumns([])
    setColumnMappings({ email: '', playbook: '', date: '' })

    try {
      // Extract Sheet ID from URL
      const sheetIdMatch = googleSheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/)
      const sheetId = sheetIdMatch ? sheetIdMatch[1] : googleSheetUrl

      // Call agent to fetch Google Sheet data
      const message = `Please fetch data from Google Sheet with ID: ${sheetId}

Use the Google Sheets integration to retrieve all data from the sheet. Return the data in CSV format so I can analyze the email domains.`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response.result) {
        // The agent should return the sheet data
        // We'll parse it as if it's CSV data
        const sheetData = result.response.result.sheet_data || result.response.result.data || ''

        if (sheetData) {
          setCsvData(sheetData)

          // Extract columns from the data
          const lines = sheetData.split('\n').filter((line: string) => line.trim())
          if (lines.length > 0) {
            const headers = lines[0].split(',').map((h: string) => h.trim().replace(/^["']|["']$/g, ''))
            setCsvColumns(headers)

            // Auto-detect columns
            const emailCol = headers.find((h: string) => /email|e-mail|mail/i.test(h)) || ''
            const playbookCol = headers.find((h: string) => /playbook|campaign|play/i.test(h)) || ''
            const dateCol = headers.find((h: string) => /date|time|created|sent/i.test(h)) || ''

            setColumnMappings({
              email: emailCol,
              playbook: playbookCol,
              date: dateCol
            })

            setShowGoogleSheetInput(false)
          } else {
            setError('Google Sheet appears to be empty')
          }
        } else {
          setError('Could not retrieve data from Google Sheet')
        }
      } else {
        setError(result.response.message || result.error || 'Failed to connect to Google Sheet')
      }
    } catch (err) {
      setError('Network error while connecting to Google Sheet')
      console.error(err)
    } finally {
      setIsLoadingSheet(false)
    }
  }, [googleSheetUrl])

  // Analyze emails with agent
  const handleAnalyze = useCallback(async () => {
    if (!csvData || !columnMappings.email || !columnMappings.playbook || !columnMappings.date) {
      setError('Please map all required columns')
      return
    }

    setIsAnalyzing(true)
    setError(null)

    try {
      // Prepare message with CSV data and column mappings
      const message = `Analyze this email data:

Column Mappings:
- Email: ${columnMappings.email}
- Playbook: ${columnMappings.playbook}
- Date: ${columnMappings.date}

CSV Data:
${csvData}

Please classify email domains as business or free, and provide analytics by playbook and week.`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response.status === 'success') {
        setResponse(result.response as AgentResponseData)

        // Auto-select first week for filtering
        const weeks = (result.response as AgentResponseData).result.by_week || []
        if (weeks.length > 0) {
          setSelectedWeek('all')
        }
      } else {
        setError(result.response.message || result.error || 'Analysis failed')
      }
    } catch (err) {
      setError('Network error during analysis')
      console.error(err)
    } finally {
      setIsAnalyzing(false)
    }
  }, [csvData, columnMappings])

  // Reset for new analysis
  const handleNewAnalysis = useCallback(() => {
    setUploadedFile(null)
    setCsvColumns([])
    setCsvData('')
    setColumnMappings({ email: '', playbook: '', date: '' })
    setResponse(null)
    setError(null)
    setSelectedWeek('all')
  }, [])

  // Download report
  const handleDownloadReport = useCallback(() => {
    if (!response || !response.result || !response.result.summary) return

    const summary = response.result.summary
    const byPlaybook = response.result.by_playbook || []
    const byWeek = response.result.by_week || []

    // Generate CSV report
    let csv = 'Email Segregation Analysis Report\n\n'
    csv += 'SUMMARY\n'
    csv += 'Total Emails,Business Emails,Free Emails,Business %,Free %\n'
    csv += `${summary.total_emails || 0},${summary.total_business || 0},${summary.total_free || 0},${(summary.business_percentage || 0).toFixed(1)}%,${(summary.free_percentage || 0).toFixed(1)}%\n\n`

    csv += 'PLAYBOOK BREAKDOWN\n'
    csv += 'Playbook Name,Total Emails,Business Emails,Free Emails,Business %\n'
    byPlaybook.forEach(p => {
      const bizPercent = p.total > 0 ? ((p.business_count / p.total) * 100).toFixed(1) : '0.0'
      csv += `${p.playbook_name},${p.total},${p.business_count},${p.free_count},${bizPercent}%\n`
    })

    csv += '\nWEEKLY BREAKDOWN\n'
    csv += 'Week,Total Emails,Business Emails,Free Emails\n'
    byWeek.forEach(w => {
      csv += `${w.week},${w.total},${w.business_count},${w.free_count}\n`
    })

    // Download
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `email-analysis-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [response])

  // Filter playbook data by week
  const filteredPlaybookData = response && response.result ? (
    selectedWeek === 'all'
      ? (response.result.by_playbook || [])
      : (response.result.by_week_and_playbook || [])
          .filter(wp => wp.week === selectedWeek)
          .map(wp => ({
            playbook_name: wp.playbook,
            business_count: wp.business_count,
            free_count: wp.free_count,
            total: wp.total
          }))
  ) : []

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 rounded-lg p-2">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Email Segregator</h1>
                <p className="text-sm text-gray-500">Domain classification and analytics</p>
              </div>
            </div>
            {response && (
              <Button variant="outline" onClick={handleNewAnalysis}>
                <RefreshCw className="h-4 w-4 mr-2" />
                New Analysis
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Section */}
        {!response && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Upload Email Data</CardTitle>
                <CardDescription>Upload a CSV or Excel file containing email addresses, playbook names, and dates</CardDescription>
              </CardHeader>
              <CardContent>
                {!showGoogleSheetInput ? (
                  <>
                    <FileUploadZone
                      onFileSelect={handleFileSelect}
                      disabled={isAnalyzing || isLoadingSheet}
                    />

                    {uploadedFile && (
                      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{uploadedFile.name}</p>
                          <p className="text-sm text-gray-600">
                            {(uploadedFile.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      </div>
                    )}

                    <div className="mt-4 text-center">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-200" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="px-2 bg-white text-gray-500">or</span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setShowGoogleSheetInput(true)}
                        disabled={isAnalyzing || isLoadingSheet}
                        className="mt-4"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Connect Google Sheet
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="sheet-url">Google Sheet URL or ID</Label>
                      <Input
                        id="sheet-url"
                        type="text"
                        placeholder="https://docs.google.com/spreadsheets/d/... or Sheet ID"
                        value={googleSheetUrl}
                        onChange={(e) => setGoogleSheetUrl(e.target.value)}
                        disabled={isLoadingSheet}
                        className="mt-2"
                      />
                      <p className="text-sm text-gray-500 mt-1">
                        Paste the full Google Sheet URL or just the Sheet ID
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleConnectGoogleSheet}
                        disabled={isLoadingSheet || !googleSheetUrl.trim()}
                        className="flex-1 bg-blue-600 hover:bg-blue-700"
                      >
                        {isLoadingSheet ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Loading Sheet...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Connect Sheet
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowGoogleSheetInput(false)
                          setGoogleSheetUrl('')
                        }}
                        disabled={isLoadingSheet}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Column Mapping */}
            {csvColumns.length > 0 && (
              <ColumnMapping
                csvColumns={csvColumns}
                mappings={columnMappings}
                onMappingChange={handleMappingChange}
                onAnalyze={handleAnalyze}
                isAnalyzing={isAnalyzing}
              />
            )}

            {/* Error Display */}
            {error && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-900">Analysis Error</p>
                      <p className="text-sm text-red-700 mt-1">{error}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Results Section */}
        {response && response.result && response.result.summary && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <SummaryCard
                title="Total Emails"
                value={response.result.summary.total_emails || 0}
                icon={Mail}
                variant="default"
              />
              <SummaryCard
                title="Business Emails"
                value={response.result.summary.total_business || 0}
                percentage={response.result.summary.business_percentage || 0}
                icon={Building}
                variant="success"
              />
              <SummaryCard
                title="Free Emails"
                value={response.result.summary.total_free || 0}
                percentage={response.result.summary.free_percentage || 0}
                icon={Users}
                variant="warning"
              />
            </div>

            {/* Playbook Breakdown */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">Playbook Breakdown</CardTitle>
                    <CardDescription>Email distribution across playbooks and campaigns</CardDescription>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Weeks</SelectItem>
                          {(response.result.by_week || []).map((week) => (
                            <SelectItem key={week.week} value={week.week}>
                              {week.week}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button variant="outline" onClick={handleDownloadReport}>
                      <Download className="h-4 w-4 mr-2" />
                      Download Report
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-semibold">Playbook Name</TableHead>
                      <TableHead className="text-right font-semibold">Total Emails</TableHead>
                      <TableHead className="text-right font-semibold">Business Emails</TableHead>
                      <TableHead className="text-right font-semibold">Free Emails</TableHead>
                      <TableHead className="text-right font-semibold">Business %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPlaybookData.length > 0 ? (
                      filteredPlaybookData.map((playbook, idx) => {
                        const bizPercent = playbook.total > 0
                          ? ((playbook.business_count / playbook.total) * 100)
                          : 0
                        return (
                          <TableRow key={idx} className={idx % 2 === 0 ? 'bg-gray-50' : ''}>
                            <TableCell className="font-medium">{playbook.playbook_name}</TableCell>
                            <TableCell className="text-right">{playbook.total}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                {playbook.business_count}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                                {playbook.free_count}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-green-500 rounded-full transition-all"
                                    style={{ width: `${bizPercent}%` }}
                                  />
                                </div>
                                <span className="text-sm font-medium text-gray-700 w-12 text-right">
                                  {bizPercent.toFixed(1)}%
                                </span>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                          No data available for selected week
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Top Business Domains */}
            {response.result.top_business_domains && response.result.top_business_domains.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                    Top Business Domains
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {response.result.top_business_domains.map((domain, idx) => (
                      <div key={idx} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="font-medium text-gray-900 truncate">{domain.domain}</p>
                        <p className="text-sm text-gray-600">{domain.count} emails</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Processing Notes */}
            {response.result.processing_notes && (
              <Card className="bg-slate-50 border-slate-200">
                <CardContent className="p-4">
                  <p className="text-sm text-slate-700">
                    <span className="font-medium">Note:</span> {response.result.processing_notes}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
