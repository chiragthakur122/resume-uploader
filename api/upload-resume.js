import { google } from "googleapis"
import formidable from "formidable"
import fs from "fs"

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  const form = formidable()

  form.parse(req, async (err, fields, files) => {
    if (err) {
      return res.status(500).json({ error: "File parsing failed" })
    }

    const file = files.file[0]

    try {
      const auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: process.env.GOOGLE_CLIENT_EMAIL,
          private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        },
        scopes: ["https://www.googleapis.com/auth/drive.file"],
      })

      const drive = google.drive({ version: "v3", auth })

      const response = await drive.files.create({
        requestBody: {
          name: file.originalFilename,
          parents: [process.env.GOOGLE_FOLDER_ID],
        },
        media: {
          mimeType: file.mimetype,
          body: fs.createReadStream(file.filepath),
        },
      })

      return res.status(200).json({
        fileId: response.data.id,
      })
    } catch (error) {
      return res.status(500).json({ error: "Upload failed" })
    }
  })
}
